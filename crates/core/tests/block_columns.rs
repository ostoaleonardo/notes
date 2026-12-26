use engine::syntax::{BlockColumns, BlockIndex, BlockOptions, scan_blocks_utf16};

const PER_PARAGRAPH: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 4096,
};

const NOTE: &str = "# Title\n\nFirst[^a] and second[^b] and again[^a].\n\n## Part\n\n```\ncode\n```\n\n[ref]: https://example.com\n\n[^a]: Note a\n[^b]: Note b\n";

fn expand(columns: &BlockColumns) -> BlockIndex {
	let mut blocks = Vec::new();
	let mut start = 0;
	let mut cursor = 0;

	for position in 0..columns.blocks.spans.starts.len() {
		start += columns.blocks.spans.starts[position] as usize;
		let count = columns.blocks.use_counts[position] as usize;
		let footnotes = (0..count)
			.map(|used| engine::syntax::FootnoteUse {
				footnote: columns.blocks.uses[cursor + used * 2] as usize,
				before: columns.blocks.uses[cursor + used * 2 + 1] as usize,
			})
			.collect();
		cursor += count * 2;

		blocks.push(engine::syntax::Block {
			start,
			end: start + columns.blocks.spans.lengths[position] as usize,
			first_line: columns.blocks.first_lines[position] as usize,
			line_count: columns.blocks.line_counts[position] as usize,
			forced: columns.blocks.forced.contains(&(position as u64)),
			footnotes,
		});
	}

	let mut start = 0;
	let definitions = (0..columns.definitions.spans.starts.len())
		.map(|position| {
			start += columns.definitions.spans.starts[position] as usize;

			engine::syntax::Definition {
				kind: if columns.definitions.footnote.contains(&(position as u64)) {
					engine::syntax::DefinitionKind::Footnote
				} else {
					engine::syntax::DefinitionKind::Reference
				},
				start,
				end: start + columns.definitions.spans.lengths[position] as usize,
			}
		})
		.collect();

	let footnotes = (0..columns.footnotes.labels.len())
		.map(|position| engine::syntax::Footnote {
			label: columns.footnotes.labels[position].clone(),
			references: columns.footnotes.references[position] as usize,
			first_block: columns.footnotes.first_blocks[position] as usize,
		})
		.collect();

	let headings = (0..columns.headings.texts.len())
		.map(|position| engine::headings::LocatedHeading {
			level: columns.headings.levels[position] as usize,
			text: columns.headings.texts[position].clone(),
			block: columns.headings.blocks[position] as usize,
		})
		.collect();

	BlockIndex {
		body_start: columns.body_start as usize,
		blocks,
		definitions,
		footnotes,
		headings,
	}
}

#[test]
fn columns_expand_back_to_the_same_index() {
	for options in [PER_PARAGRAPH, BlockOptions::default()] {
		let index = scan_blocks_utf16(NOTE, options);

		assert_eq!(expand(&index.columns()), index);
	}
}

#[test]
fn columns_of_an_empty_note_expand_back_to_the_same_index() {
	let index = scan_blocks_utf16("", BlockOptions::default());

	assert_eq!(expand(&index.columns()), index);
	assert!(index.columns().headings.texts.is_empty());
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
