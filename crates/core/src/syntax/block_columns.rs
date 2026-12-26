use super::blocks::{BlockIndex, DefinitionKind};
use super::constants::BLOCK_COLUMNS_VERSION;

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct SpanColumns {
	pub starts: Vec<u64>,
	pub lengths: Vec<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BlockColumns {
	pub version: u64,
	pub body_start: u64,
	pub blocks: BlockColumn,
	pub definitions: DefinitionColumns,
	pub footnotes: FootnoteColumns,
	pub headings: HeadingColumns,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct BlockColumn {
	pub spans: SpanColumns,
	pub first_lines: Vec<u64>,
	pub line_counts: Vec<u64>,
	pub forced: Vec<u64>,
	pub use_counts: Vec<u64>,
	pub uses: Vec<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct DefinitionColumns {
	pub spans: SpanColumns,
	pub footnote: Vec<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct FootnoteColumns {
	pub labels: Vec<String>,
	pub references: Vec<u64>,
	pub first_blocks: Vec<u64>,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct HeadingColumns {
	pub levels: Vec<u64>,
	pub texts: Vec<String>,
	pub blocks: Vec<u64>,
}

fn spans(items: impl Iterator<Item = (usize, usize)>) -> SpanColumns {
	let mut columns = SpanColumns::default();
	let mut previous = 0;

	for (start, end) in items {
		columns.starts.push((start - previous) as u64);
		columns.lengths.push((end - start) as u64);
		previous = start;
	}

	columns
}

fn positions<T>(items: &[T], keep: impl Fn(&T) -> bool) -> Vec<u64> {
	items
		.iter()
		.enumerate()
		.filter(|(_, item)| keep(item))
		.map(|(position, _)| position as u64)
		.collect()
}

impl BlockIndex {
	pub fn columns(&self) -> BlockColumns {
		BlockColumns {
			version: BLOCK_COLUMNS_VERSION,
			body_start: self.body_start as u64,
			blocks: BlockColumn {
				spans: spans(self.blocks.iter().map(|block| (block.start, block.end))),
				first_lines: self.blocks.iter().map(|b| b.first_line as u64).collect(),
				line_counts: self.blocks.iter().map(|b| b.line_count as u64).collect(),
				forced: positions(&self.blocks, |block| block.forced),
				use_counts: self
					.blocks
					.iter()
					.map(|b| b.footnotes.len() as u64)
					.collect(),
				uses: self
					.blocks
					.iter()
					.flat_map(|block| &block.footnotes)
					.flat_map(|used| [used.footnote as u64, used.before as u64])
					.collect(),
			},
			definitions: DefinitionColumns {
				spans: spans(self.definitions.iter().map(|d| (d.start, d.end))),
				footnote: positions(&self.definitions, |definition| {
					definition.kind == DefinitionKind::Footnote
				}),
			},
			footnotes: FootnoteColumns {
				labels: self.footnotes.iter().map(|f| f.label.clone()).collect(),
				references: self.footnotes.iter().map(|f| f.references as u64).collect(),
				first_blocks: self
					.footnotes
					.iter()
					.map(|f| f.first_block as u64)
					.collect(),
			},
			headings: HeadingColumns {
				levels: self.headings.iter().map(|h| h.level as u64).collect(),
				texts: self.headings.iter().map(|h| h.text.clone()).collect(),
				blocks: self.headings.iter().map(|h| h.block as u64).collect(),
			},
		}
	}
}
