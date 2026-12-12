use super::constants::LINE_FEED;
use crate::syntax::code_segments;
use crate::syntax::patterns::{
	BLOCK_ID_STANDALONE, BLOCK_ID_TRAILING, BLOCK_STANDALONE_ID_GROUP, BLOCK_TRAILING_ID_GROUP,
	HEADING_PREFIX, LIST_ITEM,
};
use crate::syntax::{Line, split_lines};
use std::borrow::Cow;

type Group<'a> = Vec<Line<'a>>;

struct Block {
	id: String,
	text: String,
}

fn indent(text: &str) -> usize {
	text.chars().take_while(|c| c.is_whitespace()).count()
}

fn strip_trailing_id(text: &str) -> Cow<'_, str> {
	BLOCK_ID_TRAILING.replace(text, "")
}

fn group_lines(text: &str) -> Vec<Group<'_>> {
	let code = code_segments(text);
	let mut groups: Vec<Group> = Vec::new();
	let mut open = false;
	let mut range = 0;

	for line in split_lines(text) {
		while range < code.len() && code[range].end <= line.start {
			range += 1;
		}

		let inside = range < code.len() && line.start >= code[range].start;

		if line.text.trim().is_empty() || inside {
			open = false;
		} else if HEADING_PREFIX.is_match(line.text) {
			groups.push(vec![line]);
			open = false;
		} else if open {
			if let Some(group) = groups.last_mut() {
				group.push(line);
			}
		} else {
			groups.push(vec![line]);
			open = true;
		}
	}

	groups
}

fn join<'a>(lines: impl IntoIterator<Item = Cow<'a, str>>) -> String {
	lines.into_iter().collect::<Vec<_>>().join(LINE_FEED)
}

fn plain<'a>(lines: &'a [Line<'a>]) -> impl Iterator<Item = Cow<'a, str>> {
	lines.iter().map(|line| Cow::Borrowed(line.text))
}

fn list_item_text(group: &Group, index: usize) -> String {
	let level = indent(group[index].text);
	let children = group[index + 1..]
		.iter()
		.take_while(|next| indent(next.text) > level)
		.map(|next| Cow::Borrowed(next.text));

	join(std::iter::once(strip_trailing_id(group[index].text)).chain(children))
}

fn group_blocks(group: &Group, previous: Option<&Group>) -> Vec<Block> {
	let mut blocks = Vec::new();

	for (index, line) in group.iter().enumerate() {
		if let Some(found) = BLOCK_ID_STANDALONE.captures(line.text.trim()) {
			let id = found[BLOCK_STANDALONE_ID_GROUP].to_string();
			let target = if index > 0 {
				Some(&group[..index])
			} else {
				previous.map(Vec::as_slice)
			};

			if let Some(lines) = target {
				blocks.push(Block {
					id,
					text: join(plain(lines)),
				});
			}

			continue;
		}

		let Some(found) = BLOCK_ID_TRAILING.captures(line.text) else {
			continue;
		};

		let id = found[BLOCK_TRAILING_ID_GROUP].to_string();

		if LIST_ITEM.is_match(line.text) {
			blocks.push(Block {
				id,
				text: list_item_text(group, index),
			});
		} else if index == group.len() - 1 {
			let text =
				join(plain(&group[..index]).chain(std::iter::once(strip_trailing_id(line.text))));

			blocks.push(Block { id, text });
		}
	}

	blocks
}

pub fn extract_block(text: &str, id: &str) -> Option<String> {
	let groups = group_lines(text);

	groups
		.iter()
		.enumerate()
		.flat_map(|(index, group)| group_blocks(group, index.checked_sub(1).map(|p| &groups[p])))
		.find(|block| block.id == id)
		.map(|block| block.text)
}
