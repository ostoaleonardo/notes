use engine::search::parse_query;
use serde_json::Value;

const FIXTURE: &str = include_str!("fixtures/search_parser.json");

fn cases() -> Vec<(String, Value)> {
	let parsed: Vec<Value> = serde_json::from_str(FIXTURE).unwrap();

	parsed
		.into_iter()
		.map(|case| {
			(
				case["query"].as_str().unwrap().to_string(),
				case["ast"].clone(),
			)
		})
		.collect()
}

#[test]
fn parses_every_recorded_query_like_the_reference_parser() {
	let mut failures = Vec::new();

	for (query, expected) in cases() {
		let actual = parse_query(&query);

		if actual != expected {
			failures.push(format!(
				"{query:?}\n  expected {expected}\n  actual   {actual}"
			));
		}
	}

	assert!(failures.is_empty(), "{}", failures.join("\n"));
}

#[test]
fn reports_positions_in_utf16_units() {
	let ast = parse_query("😀 tag:é");
	let filter = &ast["children"][1];

	assert_eq!(filter["start"], 3);
	assert_eq!(filter["end"], 8);
	assert_eq!(filter["raw"], "tag:é");
}

#[test]
fn an_empty_query_has_no_children() {
	let ast = parse_query("");

	assert_eq!(ast["type"], "and");
	assert_eq!(ast["children"].as_array().unwrap().len(), 0);
}
