use super::blocks::BlockIndex;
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
	pub footnotes: u64,
}

#[derive(Debug, Clone, PartialEq, Eq, Default)]
pub struct BlockColumn {
	pub spans: SpanColumns,
	pub first_lines: Vec<u64>,
	pub line_counts: Vec<u64>,
	pub forced: Vec<u64>,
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
			},
			footnotes: self.footnotes.len() as u64,
		}
	}
}
