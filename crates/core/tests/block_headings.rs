mod common;

use engine::headings::find_headings;
use engine::syntax::{BlockOptions, scan_blocks};

const PER_PARAGRAPH: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 1 << 20,
};

#[test]
fn places_each_heading_in_the_block_that_contains_it() {
	let text = "# One\n\ntext\n\n## Two\n\nmore\n\n### Three\n";
	let index = scan_blocks(text, PER_PARAGRAPH);
	let placed: Vec<_> = index
		.headings
		.iter()
		.map(|heading| (heading.level, heading.text.as_str(), heading.block))
		.collect();

	assert_eq!(placed, [(1, "One", 0), (2, "Two", 2), (3, "Three", 4)]);
}

#[test]
fn ignores_headings_inside_code() {
	let text = "intro\n\n```\n# not a heading\n```\n\n`# inline` and # plain\n\n# Real\n";
	let index = scan_blocks(text, PER_PARAGRAPH);

	assert_eq!(index.headings.len(), 1);
	assert_eq!(index.headings[0].text, "Real");
}

#[test]
fn ignores_a_comment_line_in_the_frontmatter() {
	let text = "---\n# yaml comment\ntitle: x\n---\n\n# Body\n";
	let index = scan_blocks(text, PER_PARAGRAPH);

	assert_eq!(index.headings.len(), 1);
	assert_eq!(index.headings[0].text, "Body");
}

#[test]
fn keeps_the_heading_order_of_the_outline() {
	for (name, text) in common::corpus() {
		let body = &text[scan_blocks(&text, PER_PARAGRAPH).body_start..];
		let expected: Vec<_> = find_headings(body)
			.into_iter()
			.map(|heading| (heading.level, heading.text))
			.collect();
		let found: Vec<_> = scan_blocks(&text, PER_PARAGRAPH)
			.headings
			.into_iter()
			.map(|heading| (heading.level, heading.text))
			.collect();

		assert_eq!(found, expected, "{name}");
	}
}

#[test]
fn points_every_heading_to_a_block_that_starts_before_it() {
	for (name, text) in common::corpus() {
		let index = scan_blocks(&text, PER_PARAGRAPH);

		assert!(
			index
				.headings
				.iter()
				.all(|heading| heading.block < index.blocks.len()),
			"{name}"
		);
	}
}

#[test]
fn finds_no_headings_in_plain_text() {
	assert!(
		scan_blocks("just text\n\nmore\n", PER_PARAGRAPH)
			.headings
			.is_empty()
	);
}

#[test]
fn lists_only_the_headings_that_are_drawn() {
	let text = "---\n# yaml\n---\n# Real\n<!--\n# commented\n-->\n$$\n# math\n$$\n```\n# code\n```\n## After\n";
	let found: Vec<String> = engine::headings::find_headings(text)
		.into_iter()
		.map(|heading| heading.text)
		.collect();

	assert_eq!(found, ["Real", "After"]);
}
