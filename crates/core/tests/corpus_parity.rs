mod common;

use common::{corpus, dedupe_ignoring_case, expected, frontmatter_of, strings};
use engine::syntax::{inline_tags, wiki_links};

#[test]
fn extracts_the_same_wiki_links_as_the_reference_corpus() {
	let expected = expected();

	for (name, text) in corpus() {
		let reference: Vec<String> = strings(&expected[&name]["links"])
			.into_iter()
			.filter(|link| !frontmatter_of(&text).contains(&format!("[[{link}")))
			.collect();

		assert_eq!(wiki_links(&text), reference, "links of {name}");
	}
}

#[test]
fn extracts_the_same_inline_tags_as_the_reference_corpus() {
	let expected = expected();

	for (name, text) in corpus() {
		let reference: Vec<String> = expected[&name]["tags"]
			.as_array()
			.expect("tags")
			.iter()
			.map(|tag| tag["name"].as_str().expect("name").to_string())
			.collect();

		assert_eq!(
			inline_tags(&text),
			dedupe_ignoring_case(reference),
			"tags of {name}"
		);
	}
}

#[test]
fn lists_the_same_headings_as_the_reference_corpus() {
	let expected = expected();

	for (name, text) in corpus() {
		let reference: Vec<(u64, String)> = expected[&name]["headings"]
			.as_array()
			.expect("headings")
			.iter()
			.map(|heading| {
				(
					heading["level"].as_u64().expect("level"),
					heading["text"].as_str().expect("text").to_string(),
				)
			})
			.collect();
		let listed: Vec<(u64, String)> = engine::headings::find_headings(&text)
			.into_iter()
			.map(|heading| (heading.level as u64, heading.text))
			.collect();

		assert_eq!(listed, reference, "headings of {name}");
	}
}
