mod constants;
mod locate;
mod rename;
mod service;

pub use locate::LocatedHeading;
pub use rename::{HeadingRename, find_renames, rename_heading_links};
pub use service::HeadingPlan;

use crate::syntax::normalize;
use crate::syntax::open_lines;
use crate::syntax::patterns::{
	HEADING_LEVEL_GROUP, HEADING_LINE, HEADING_TEXT_GROUP, WHITESPACE_RUN,
};
use constants::{HEADING_MARK, SPACE};

pub struct Heading {
	pub level: usize,
	pub text: String,
	pub from: usize,
}

pub(crate) fn parse_heading(line: &str) -> Option<(usize, String)> {
	if !line.starts_with(HEADING_MARK) {
		return None;
	}

	let found = HEADING_LINE.captures(line)?;

	Some((
		found[HEADING_LEVEL_GROUP].len(),
		found[HEADING_TEXT_GROUP].trim().to_string(),
	))
}

pub fn find_headings(text: &str) -> Vec<Heading> {
	open_lines(text)
		.into_iter()
		.filter_map(|line| {
			let (level, text) = parse_heading(line.text)?;

			Some(Heading {
				level,
				text,
				from: line.start,
			})
		})
		.collect()
}

pub fn heading_key(text: &str) -> String {
	normalize(&WHITESPACE_RUN.replace_all(text, SPACE))
}
