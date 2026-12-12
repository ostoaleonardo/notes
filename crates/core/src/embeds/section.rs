use super::constants::{BYTE_ORDER_MARK, LINE_FEED};
use crate::headings::{find_headings, heading_key};
use crate::syntax::patterns::LINE_BREAK;

pub fn extract_section(text: &str, heading: &str) -> Option<String> {
	let found = find_headings(text);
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
