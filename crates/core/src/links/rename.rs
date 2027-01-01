use super::constants::{
	ALIAS_SEPARATOR, ANCHOR_LABEL_SEPARATOR, ANCHOR_SEPARATOR, ESCAPED_ALIAS_SEPARATOR, LINK_CLOSE,
	LINK_OPEN, PATH_SEPARATOR,
};
use super::index::{FolderPathByNote, NoteIndex, parse_link_text};
use crate::syntax::normalize;
use crate::syntax::patterns::{WIKI_LINK, WIKI_LINK_ALIAS_GROUP, WIKI_LINK_SEPARATOR_GROUP};
use crate::syntax::table_ranges;

pub fn rename_links(
	content: &str,
	target_path: &str,
	new_title: &str,
	index: &NoteIndex<'_>,
	folders: &FolderPathByNote,
	resolve_folders: &FolderPathByNote,
) -> String {
	if content.is_empty() {
		return String::new();
	}

	let folder = folders.get(target_path).map_or("", String::as_str);
	let normalized_new = normalize(new_title);

	let ambiguous = !folder.is_empty()
		&& index
			.notes()
			.iter()
			.any(|note| note.path != target_path && normalize(&note.title) == normalized_new);

	let qualified = if ambiguous {
		format!("{folder}{PATH_SEPARATOR}{new_title}")
	} else {
		new_title.to_string()
	};

	let tables = if ambiguous {
		table_ranges(content)
	} else {
		Vec::new()
	};

	WIKI_LINK
		.replace_all(content, |captures: &regex::Captures<'_>| {
			let whole = &captures[0];
			let link_text = &captures[1];
			let alias = captures
				.get(WIKI_LINK_ALIAS_GROUP)
				.map(|alias| alias.as_str());
			let separator = captures
				.get(WIKI_LINK_SEPARATOR_GROUP)
				.map_or(ALIAS_SEPARATOR.to_string(), |found| {
					found.as_str().to_string()
				});
			let resolution = index.resolve(link_text, resolve_folders, None);

			let Some(position) = resolution.note else {
				return whole.to_string();
			};

			let note = &index.notes()[position];

			if note.path != target_path
				|| normalize(parse_link_text(&resolution.target).title) != normalize(&note.title)
			{
				return whole.to_string();
			}

			let suffix = if resolution.anchor.is_empty() {
				String::new()
			} else {
				format!("{ANCHOR_SEPARATOR}{}", resolution.anchor)
			};

			if let Some(alias) = alias {
				return format!("{LINK_OPEN}{qualified}{suffix}{separator}{alias}{LINK_CLOSE}");
			}

			if !ambiguous {
				return format!("{LINK_OPEN}{new_title}{suffix}{LINK_CLOSE}");
			}

			let label = if resolution.anchor.is_empty() {
				new_title.to_string()
			} else {
				format!("{new_title}{ANCHOR_LABEL_SEPARATOR}{}", resolution.anchor)
			};

			let start = captures.get(0).map_or(0, |found| found.start());
			let pipe = if tables.iter().any(|table| table.contains(&start)) {
				ESCAPED_ALIAS_SEPARATOR.to_string()
			} else {
				ALIAS_SEPARATOR.to_string()
			};

			format!("{LINK_OPEN}{qualified}{suffix}{pipe}{label}{LINK_CLOSE}")
		})
		.into_owned()
}
