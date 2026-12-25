use super::find_headings;
use crate::syntax::Block;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LocatedHeading {
	pub level: usize,
	pub text: String,
	pub block: usize,
}

pub fn locate_headings(text: &str, body_start: usize, blocks: &[Block]) -> Vec<LocatedHeading> {
	find_headings(text)
		.into_iter()
		.filter(|heading| heading.from >= body_start)
		.filter_map(|heading| {
			let after = blocks.partition_point(|block| block.start <= heading.from);

			after.checked_sub(1).map(|block| LocatedHeading {
				level: heading.level,
				text: heading.text,
				block,
			})
		})
		.collect()
}
