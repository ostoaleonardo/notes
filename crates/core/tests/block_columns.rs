use engine::syntax::{BlockColumns, BlockIndex, BlockOptions, scan_blocks_utf16};

const PER_PARAGRAPH: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 4096,
};

const NOTE: &str = "# Title\n\nFirst[^a] and second[^b] and again[^a].\n\n## Part\n\n```\ncode\n```\n\n[ref]: https://example.com\n\n[^a]: Note a\n[^b]: Note b\n";

fn expand(columns: &BlockColumns) -> Vec<(usize, usize, usize, usize, bool)> {
	let mut start = 0;

	(0..columns.blocks.spans.starts.len())
		.map(|position| {
			start += columns.blocks.spans.starts[position] as usize;

			(
				start,
				start + columns.blocks.spans.lengths[position] as usize,
				columns.blocks.first_lines[position] as usize,
				columns.blocks.line_counts[position] as usize,
				columns.blocks.forced.contains(&(position as u64)),
			)
		})
		.collect()
}

fn blocks_of(index: &BlockIndex) -> Vec<(usize, usize, usize, usize, bool)> {
	index
		.blocks
		.iter()
		.map(|b| (b.start, b.end, b.first_line, b.line_count, b.forced))
		.collect()
}

#[test]
fn columns_expand_back_to_the_same_blocks() {
	for options in [PER_PARAGRAPH, BlockOptions::default()] {
		let index = scan_blocks_utf16(NOTE, options);
		let columns = index.columns();

		assert_eq!(expand(&columns), blocks_of(&index));
		assert_eq!(columns.footnotes, 2);
		assert_eq!(columns.body_start as usize, index.body_start);
	}
}

#[test]
fn columns_of_an_empty_note_have_no_footnotes() {
	let index = scan_blocks_utf16("", BlockOptions::default());

	assert_eq!(expand(&index.columns()), blocks_of(&index));
	assert_eq!(index.columns().footnotes, 0);
}

#[test]
fn positions_are_stored_as_deltas() {
	let index = scan_blocks_utf16(NOTE, PER_PARAGRAPH);
	let columns = index.columns();
	let total: u64 = columns.blocks.spans.starts.iter().sum();

	assert_eq!(
		total as usize,
		index.blocks.last().map_or(0, |block| block.start)
	);
}
