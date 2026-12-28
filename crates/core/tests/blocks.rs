mod common;

use engine::syntax::{BlockIndex, BlockOptions, DefinitionKind, scan_blocks, scan_blocks_utf16};
use proptest::prelude::*;

const SMALL: BlockOptions = BlockOptions {
	target_bytes: 20,
	max_bytes: 4096,
};

const TINY: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 4096,
};

fn texts(text: &str, index: &BlockIndex) -> Vec<String> {
	index
		.blocks
		.iter()
		.map(|block| text[block.start..block.end].to_string())
		.collect()
}

fn assert_tiles(text: &str, index: &BlockIndex) {
	let mut cursor = index.body_start;

	for block in &index.blocks {
		assert_eq!(block.start, cursor, "blocks must be contiguous");
		assert!(block.end >= block.start);
		assert!(text.is_char_boundary(block.start) && text.is_char_boundary(block.end));
		cursor = block.end;
	}

	assert_eq!(cursor, text.len(), "blocks must cover the whole body");
}

#[test]
fn splits_on_blank_line_before_a_root_paragraph() {
	let text = "first paragraph\n\nsecond paragraph\n\nthird paragraph\n";
	let index = scan_blocks(text, TINY);

	assert_eq!(
		texts(text, &index),
		[
			"first paragraph\n\n",
			"second paragraph\n\n",
			"third paragraph\n"
		]
	);
}

#[test]
fn never_cuts_inside_a_fenced_code_block() {
	let text = "intro text\n\n```js\nconst a = 1\n\nconst b = 2\n```\n\nafter fence\n";
	let index = scan_blocks(text, SMALL);

	assert!(
		texts(text, &index)
			.iter()
			.any(|block| block.contains("const a = 1") && block.contains("const b = 2"))
	);
}

#[test]
fn never_cuts_inside_a_tilde_fence_or_a_longer_fence() {
	let text = "intro\n\n````md\n```\ninner\n\nstill inner\n```\n\nstill code\n````\n\nafter\n";
	let index = scan_blocks(text, SMALL);
	let block = texts(text, &index)
		.into_iter()
		.find(|block| block.contains("inner"))
		.unwrap();

	assert!(block.contains("still code"));
}

#[test]
fn keeps_a_loose_list_in_one_block() {
	let text = "- one\n\n- two\n\n- three\n\nparagraph after\n";
	let index = scan_blocks(text, SMALL);

	assert_eq!(texts(text, &index)[0], "- one\n\n- two\n\n- three\n\n");
}

#[test]
fn keeps_indented_continuations_together() {
	let text = "1. item\n\n    continued item\n\nnext paragraph\n";
	let index = scan_blocks(text, SMALL);

	assert!(texts(text, &index)[0].contains("continued item"));
}

#[test]
fn never_cuts_inside_a_html_comment_or_raw_html() {
	let text =
		"intro\n\n<!--\nhidden\n\nstill hidden\n-->\n\n<pre>\nraw\n\nmore raw\n</pre>\n\nend\n";
	let index = scan_blocks(text, SMALL);
	let blocks = texts(text, &index);

	assert!(
		blocks
			.iter()
			.any(|block| block.contains("hidden") && block.contains("still hidden"))
	);
	assert!(
		blocks
			.iter()
			.any(|block| block.contains("raw") && block.contains("more raw"))
	);
}

#[test]
fn never_cuts_inside_a_math_block() {
	let text = "intro\n\n$$\na = b\n\nc = d\n$$\n\nend\n";
	let index = scan_blocks(text, SMALL);

	assert!(
		texts(text, &index)
			.iter()
			.any(|block| block.contains("a = b") && block.contains("c = d"))
	);
}

#[test]
fn starts_after_the_frontmatter() {
	let text = "---\ntitle: x\n---\n\nbody one\n\nbody two\n";
	let index = scan_blocks(text, SMALL);

	assert_eq!(&text[index.body_start..], "body one\n\nbody two\n");
	assert_eq!(index.blocks[0].first_line, 4);
	assert_tiles(text, &index);
}

#[test]
fn counts_lines_per_block() {
	let text = "one\ntwo\n\nthree\n";
	let index = scan_blocks(text, TINY);

	assert_eq!(index.blocks[0].first_line, 0);
	assert_eq!(index.blocks[0].line_count, 3);
	assert_eq!(index.blocks[1].first_line, 3);
}

#[test]
fn forces_a_cut_in_a_paragraph_without_blank_lines() {
	let text = "line of text\n".repeat(1000);
	let index = scan_blocks(
		&text,
		BlockOptions {
			target_bytes: 512,
			max_bytes: 1024,
		},
	);

	assert!(index.blocks.len() > 1);
	assert!(
		index.blocks[..index.blocks.len() - 1]
			.iter()
			.all(|block| block.forced)
	);
	assert_tiles(&text, &index);
}

#[test]
fn keeps_a_long_table_whole() {
	let rows = "| cell | cell |\n".repeat(200);
	let table = format!("| a | b |\n| :- | -: |\n{rows}");
	let text = format!("intro\n\n{table}\nafter\n");
	let index = scan_blocks(
		&text,
		BlockOptions {
			target_bytes: 4,
			max_bytes: 64,
		},
	);

	assert!(
		texts(&text, &index)
			.iter()
			.any(|block| block.starts_with(&table))
	);
	assert_tiles(&text, &index);
}

#[test]
fn never_cuts_between_a_table_header_and_its_delimiter() {
	let header = "| a long header cell | another long header cell |\n";
	let text = format!("{header}| - | - |\n| 1 | 2 |\n");
	let index = scan_blocks(
		&text,
		BlockOptions {
			target_bytes: 8,
			max_bytes: 16,
		},
	);

	assert_eq!(index.blocks.len(), 1);
}

#[test]
fn forces_a_cut_in_lines_with_pipes_that_are_not_a_table() {
	let text = "a [[note|alias]] line\n".repeat(100);
	let index = scan_blocks(
		&text,
		BlockOptions {
			target_bytes: 64,
			max_bytes: 128,
		},
	);

	assert!(index.blocks.len() > 1);
	assert_tiles(&text, &index);
}

#[test]
fn reports_reference_and_footnote_definitions() {
	let text = "text[^1] and [link][a]\n\n[a]: https://example.com\n[^1]: footnote\n    second line\n\nend\n";
	let index = scan_blocks(text, SMALL);
	let kinds: Vec<_> = index.definitions.iter().map(|d| d.kind).collect();
	let footnote = index
		.definitions
		.iter()
		.find(|d| d.kind == DefinitionKind::Footnote)
		.unwrap();

	assert_eq!(kinds, [DefinitionKind::Reference, DefinitionKind::Footnote]);
	assert!(text[footnote.start..footnote.end].contains("second line"));
}

#[test]
fn handles_windows_line_endings() {
	let text = "first\r\n\r\nsecond\r\n\r\nthird\r\n";
	let index = scan_blocks(text, TINY);

	assert_eq!(index.blocks.len(), 3);
	assert_tiles(text, &index);
}

#[test]
fn handles_empty_and_blankonly_text() {
	for text in ["", "\n", "\n\n\n"] {
		let index = scan_blocks(text, SMALL);

		assert_tiles(text, &index);
	}
}

#[test]
fn tiles_every_corpus_note_at_any_block_size() {
	for (name, text) in common::corpus() {
		for target in [1, 64, 4096] {
			let index = scan_blocks(
				&text,
				BlockOptions {
					target_bytes: target,
					max_bytes: 1 << 20,
				},
			);

			assert_tiles(&text, &index);
			assert!(
				index.blocks.iter().all(|block| !block.forced),
				"{name} should never need a forced cut"
			);
		}
	}
}

proptest! {
	#[test]
	fn tiles_any_text(text in "(?s)[ -~\n\t\u{e9}\u{4e2d}]{0,400}", target in 1usize..200, max in 16usize..400) {
		let index = scan_blocks(&text, BlockOptions { target_bytes: target, max_bytes: max.max(target) });

		assert_tiles(&text, &index);
	}

	#[test]
	fn unforced_blocks_never_split_a_fence(blocks in prop::collection::vec("[a-z ]{1,12}", 1..12)) {
		let text = format!("```\n{}\n```\n\nafter\n", blocks.join("\n\n"));
		let index = scan_blocks(&text, BlockOptions { target_bytes: 1, max_bytes: 1 << 20 });
		let fenced = texts(&text, &index).into_iter().find(|block| block.starts_with("```")).unwrap();

		prop_assert!(fenced.trim_end().ends_with("```"));
	}
}

#[test]
fn reports_offsets_in_utf16_units_for_javascript() {
	let text = "h\u{e9}llo \u{1f600}\n\nw\u{f6}rld\n";
	let bytes = scan_blocks(text, TINY);
	let units = scan_blocks_utf16(text, TINY);
	let js: Vec<u16> = text.encode_utf16().collect();

	assert_eq!(bytes.blocks.len(), units.blocks.len());
	assert_ne!(bytes.blocks[0].end, units.blocks[0].end);

	let joined: String = units
		.blocks
		.iter()
		.map(|block| String::from_utf16(&js[block.start..block.end]).unwrap())
		.collect();

	assert_eq!(joined, text);
}

proptest! {
	#[test]
	fn utf16_blocks_tile_the_javascript_string(text in "(?s)[ -~\n\u{e9}\u{4e2d}\u{1f600}]{0,300}") {
		let index = scan_blocks_utf16(&text, TINY);
		let length = text.encode_utf16().count();
		let mut cursor = index.body_start;

		for block in &index.blocks {
			prop_assert_eq!(block.start, cursor);
			cursor = block.end;
		}

		prop_assert_eq!(cursor, length);
	}
}
