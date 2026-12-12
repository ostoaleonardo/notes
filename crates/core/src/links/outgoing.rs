use super::constants::MISSING_KEY_PREFIX;
use super::index::{FolderPathByNote, NoteIndex};
use crate::attachments::is_file_link_target;
use crate::syntax::map_outside_code;
use crate::syntax::patterns::{WIKI_LINK, WIKI_LINK_TARGET_GROUP};
use std::collections::HashSet;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct OutgoingLink {
	pub key: String,
	pub path: Option<String>,
	pub title: String,
}

fn link_texts(content: &str) -> Vec<String> {
	let mut texts = Vec::new();

	map_outside_code(content, |segment| {
		texts.extend(
			WIKI_LINK
				.captures_iter(segment)
				.map(|found| found[WIKI_LINK_TARGET_GROUP].to_string()),
		);

		String::new()
	});

	texts
}

pub fn outgoing_links(
	content: &str,
	self_path: &str,
	index: &NoteIndex<'_>,
	folders: &FolderPathByNote,
) -> Vec<OutgoingLink> {
	let mut seen = HashSet::new();
	let mut links = Vec::new();

	for text in link_texts(content) {
		let resolution = index.resolve(&text, folders, Some(self_path));
		let name = resolution.target.trim();
		let note = resolution.note.map(|position| &index.notes()[position]);

		if name.is_empty() || note.is_some_and(|found| found.path == self_path) {
			continue;
		}

		if note.is_none() && is_file_link_target(name) {
			continue;
		}

		let key = note.map_or_else(
			|| format!("{MISSING_KEY_PREFIX}{}", name.to_lowercase()),
			|found| found.path.clone(),
		);

		if seen.insert(key.clone()) {
			links.push(OutgoingLink {
				key,
				path: note.map(|found| found.path.clone()),
				title: note.map_or_else(|| name.to_string(), |found| found.title.clone()),
			});
		}
	}

	links
}
