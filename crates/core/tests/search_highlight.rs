use engine::search::Highlighter;
use serde_json::{Value, json};

const FIXTURE: &str = include_str!("fixtures/search_snippets.json");

fn as_json(snippets: &[engine::search::Snippet]) -> Value {
	Value::Array(
		snippets
			.iter()
			.map(|snippet| json!({ "text": snippet.text, "ranges": snippet.ranges }))
			.collect(),
	)
}

#[test]
fn builds_snippets_like_the_reference_implementation() {
	let fixture: Value = serde_json::from_str(FIXTURE).unwrap();
	let contents = fixture["contents"].as_array().unwrap();
	let mut failures = Vec::new();

	for case in fixture["cases"].as_array().unwrap() {
		let query = case["query"].as_str().unwrap();
		let match_case = case["matchCase"].as_bool().unwrap();
		let limit = case["limit"].as_u64().unwrap() as usize;
		let highlighter = Highlighter::new(query, match_case);

		for (index, content) in contents.iter().enumerate() {
			let actual = as_json(&highlighter.snippets(content.as_str().unwrap(), limit));
			let expected = &case["snippets"][index];

			if &actual != expected {
				failures.push(format!(
					"{query:?} case={match_case} limit={limit} content#{index}\n  expected {expected}\n  actual   {actual}"
				));
			}
		}
	}

	assert!(failures.is_empty(), "{}", failures.join("\n"));
}

#[test]
fn a_query_without_text_has_no_snippets() {
	let highlighter = Highlighter::new("tag:work -draft", false);

	assert!(highlighter.snippets("some work draft", 3).is_empty());
}

#[test]
fn stops_after_the_requested_number_of_snippets() {
	let highlighter = Highlighter::new("a", false);

	assert_eq!(highlighter.snippets("a\na\na\na", 2).len(), 2);
}
