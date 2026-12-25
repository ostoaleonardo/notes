mod constants;
mod locate;
mod rename;
mod service;

pub use locate::{LocatedHeading, locate_headings};
pub use rename::{HeadingRename, find_renames, rename_heading_links};
pub use service::HeadingPlan;

use crate::syntax::normalize;
use crate::syntax::patterns::{
	HEADING_LEVEL_GROUP, HEADING_LINE, HEADING_TEXT_GROUP, WHITESPACE_RUN,
};
use crate::syntax::{code_segments, split_lines};
use constants::SPACE;

pub struct Heading {
	pub level: usize,
	pub text: String,
	pub from: usize,
}

pub fn find_headings(text: &str) -> Vec<Heading> {
	let code = code_segments(text);

	split_lines(text)
		.into_iter()
		.filter(|line| !code.iter().any(|range| range.contains(&line.start)))
		.filter_map(|line| {
			let found = HEADING_LINE.captures(line.text)?;

			Some(Heading {
				level: found[HEADING_LEVEL_GROUP].len(),
				text: found[HEADING_TEXT_GROUP].trim().to_string(),
				from: line.start,
			})
		})
		.collect()
}

pub fn heading_key(text: &str) -> String {
	normalize(&WHITESPACE_RUN.replace_all(text, SPACE))
}
