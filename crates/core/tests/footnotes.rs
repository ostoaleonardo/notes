use engine::syntax::{BlockIndex, BlockOptions, FootnoteUse, scan_blocks};
use serde_json::Value;
use std::fs;
use std::path::PathBuf;

const PER_PARAGRAPH: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 1 << 20,
};

const WHOLE_NOTE: BlockOptions = BlockOptions {
	target_bytes: 1 << 20,
	max_bytes: 1 << 20,
};

fn reference_cases() -> Vec<Value> {
	let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/footnotes.json");
	let text = fs::read_to_string(path).expect("footnotes.json");

	serde_json::from_str(&text).expect("valid json")
}

fn numbered(index: &BlockIndex) -> Vec<(String, usize)> {
	index
		.footnotes
		.iter()
		.map(|footnote| (footnote.label.clone(), footnote.references))
		.collect()
}

#[test]
fn numbers_footnotes_like_the_markdown_parser() {
	for case in reference_cases() {
		let name = case["name"].as_str().expect("name");
		let text = case["text"].as_str().expect("text");
		let expected: Vec<(String, usize)> = case["footnotes"]
			.as_array()
			.expect("footnotes")
			.iter()
			.map(|entry| {
				(
					entry["label"].as_str().expect("label").to_string(),
					entry["references"].as_u64().expect("references") as usize,
				)
			})
			.collect();

		for options in [PER_PARAGRAPH, WHOLE_NOTE] {
			assert_eq!(numbered(&scan_blocks(text, options)), expected, "{name}");
		}
	}
}

#[test]
fn reports_how_many_references_came_before_each_block() {
	let text = "x[^a]\n\ny[^a] z[^b]\n\nw[^a]\n\n[^a]: A\n\n[^b]: B\n";
	let index = scan_blocks(text, PER_PARAGRAPH);

	assert_eq!(
		index.blocks[0].footnotes,
		[FootnoteUse {
			footnote: 0,
			before: 0
		}]
	);
	assert_eq!(
		index.blocks[1].footnotes,
		[
			FootnoteUse {
				footnote: 0,
				before: 1
			},
			FootnoteUse {
				footnote: 1,
				before: 0
			}
		]
	);
	assert_eq!(
		index.blocks[2].footnotes,
		[FootnoteUse {
			footnote: 0,
			before: 2
		}]
	);
}

#[test]
fn records_the_block_of_the_first_reference() {
	let text = "intro\n\nfirst[^a]\n\nsecond[^b]\n\nagain[^a]\n\n[^a]: A\n\n[^b]: B\n";
	let index = scan_blocks(text, PER_PARAGRAPH);

	assert_eq!(index.footnotes[0].first_block, 1);
	assert_eq!(index.footnotes[1].first_block, 2);
}

#[test]
fn counts_each_footnote_once_per_block_in_the_block_list() {
	let text = "a[^x] b[^x] c[^x]\n\n[^x]: X\n";
	let index = scan_blocks(text, PER_PARAGRAPH);

	assert_eq!(index.blocks[0].footnotes.len(), 1);
	assert_eq!(index.footnotes[0].references, 3);
}

#[test]
fn leaves_blocks_without_footnotes_empty() {
	let index = scan_blocks("plain\n\ntext\n", PER_PARAGRAPH);

	assert!(index.footnotes.is_empty());
	assert!(index.blocks.iter().all(|block| block.footnotes.is_empty()));
}

#[test]
fn totals_match_for_any_block_size() {
	for (name, text) in reference_cases().iter().map(|case| {
		(
			case["name"].as_str().unwrap(),
			case["text"].as_str().unwrap(),
		)
	}) {
		let whole = numbered(&scan_blocks(text, WHOLE_NOTE));
		let split = numbered(&scan_blocks(text, PER_PARAGRAPH));

		assert_eq!(whole, split, "{name}");
	}
}
