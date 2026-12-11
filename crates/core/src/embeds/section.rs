use super::constants::{BYTE_ORDER_MARK, LINE_FEED, SPACE};
use super::lines::split_lines;
use crate::syntax::code_segments;
use crate::syntax::normalize;
use crate::syntax::patterns::{
	HEADING_LEVEL_GROUP, HEADING_LINE, HEADING_TEXT_GROUP, LINE_BREAK, WHITESPACE_RUN,
};

struct Heading {
	level: usize,
	text: String,
	from: usize,
}

fn headings(text: &str) -> Vec<Heading> {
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

fn heading_key(text: &str) -> String {
	normalize(&WHITESPACE_RUN.replace_all(text, SPACE))
}

pub fn extract_section(text: &str, heading: &str) -> Option<String> {
	let found = headings(text);
	let name = heading_key(heading);
	let index = found
		.iter()
		.position(|candidate| heading_key(&candidate.text) == name)?;
	let level = found[index].level;
	let from = found[index].from;
	let to = found[index + 1..]
		.iter()
		.find(|next| next.level <= level)
		.map_or(text.len(), |next| next.from);

	Some(
		LINE_BREAK
			.replace_all(&text[from..to], LINE_FEED)
			.trim_matches(|c: char| c.is_whitespace() || c == BYTE_ORDER_MARK)
			.to_string(),
	)
}
