use super::constants::{ANCHOR_SEPARATOR, BLOCK_ANCHOR_PREFIX, LINK_CLOSE, LINK_OPEN};
use super::{find_headings, heading_key};
use crate::links::{FolderPathByNote, NoteIndex};
use crate::syntax::map_outside_code;
use crate::syntax::patterns::{WIKI_LINK, WIKI_LINK_ALIAS_GROUP, WIKI_LINK_SEPARATOR_GROUP};
use std::collections::HashMap;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HeadingRename {
	pub from: String,
	pub to: String,
}

pub fn find_renames(previous: &str, next: &str) -> Vec<HeadingRename> {
	let before = find_headings(previous);
	let after = find_headings(next);

	if before.len() != after.len() {
		return Vec::new();
	}

	before
		.into_iter()
		.zip(after)
		.filter(|(old, new)| old.level == new.level && old.text != new.text)
		.map(|(old, new)| HeadingRename {
			from: old.text,
			to: new.text,
		})
		.collect()
}

pub fn rename_heading_links(
	content: &str,
	target_path: &str,
	renames: &[HeadingRename],
	index: &NoteIndex<'_>,
	folders: &FolderPathByNote,
	self_path: &str,
) -> String {
	if content.is_empty() || renames.is_empty() {
		return content.to_string();
	}

	let targets: HashMap<String, &str> = renames
		.iter()
		.map(|rename| (heading_key(&rename.from), rename.to.as_str()))
		.collect();

	map_outside_code(content, |segment| {
		WIKI_LINK
			.replace_all(segment, |captures: &regex::Captures<'_>| {
				let whole = &captures[0];
				let resolution = index.resolve(&captures[1], folders, Some(self_path));

				let points_to_target = resolution
					.note
					.is_some_and(|position| index.notes()[position].path == target_path);

				if !points_to_target
					|| resolution.anchor.is_empty()
					|| resolution.anchor.starts_with(BLOCK_ANCHOR_PREFIX)
				{
					return whole.to_string();
				}

				let Some(renamed) = targets.get(&heading_key(&resolution.anchor)) else {
					return whole.to_string();
				};

				let link = format!("{}{ANCHOR_SEPARATOR}{renamed}", resolution.target);

				match (
					captures.get(WIKI_LINK_SEPARATOR_GROUP),
					captures.get(WIKI_LINK_ALIAS_GROUP),
				) {
					(Some(separator), Some(alias)) => format!(
						"{LINK_OPEN}{link}{}{}{LINK_CLOSE}",
						separator.as_str(),
						alias.as_str()
					),
					_ => format!("{LINK_OPEN}{link}{LINK_CLOSE}"),
				}
			})
			.into_owned()
	})
}
