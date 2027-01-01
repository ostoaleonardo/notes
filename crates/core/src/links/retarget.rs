use super::constants::{
	ABSOLUTE_PREFIX, ANGLE_OPEN, CURRENT_SEGMENT, PARENT_SEGMENT, PATH_SEPARATOR, URL_ESCAPES,
};
use super::files::{file_name_of, find_file, sort_by_depth};
use crate::model::FileRefSyntax;
use crate::state::paths::rewrite_path;
use crate::syntax::file_refs::locate;

pub struct Move<'a> {
	pub from: &'a str,
	pub to: &'a str,
}

impl Move<'_> {
	pub fn apply(&self, path: &str) -> String {
		rewrite_path(path, self.from, self.to)
	}
}

pub fn retarget_body(
	body: &str,
	note_path: &str,
	change: &Move<'_>,
	named: &dyn Fn(&str) -> Vec<String>,
) -> Option<String> {
	let next_note = change.apply(note_path);
	let mut edits = Vec::new();

	for found in locate(body) {
		let Some(span) = found.span else {
			continue;
		};
		let candidates = named(&file_name_of(&found.path));
		let Some(current) = find_file(note_path, &found.path, &candidates) else {
			continue;
		};
		let expected = change.apply(current);
		let mut moved: Vec<String> = candidates.iter().map(|path| change.apply(path)).collect();

		sort_by_depth(&mut moved);

		let keeps =
			|reference: &str| find_file(&next_note, reference, &moved) == Some(expected.as_str());

		if keeps(&found.path) {
			continue;
		}

		let from_root = format!("{ABSOLUTE_PREFIX}{expected}");
		let preferred = if found.path.starts_with(PATH_SEPARATOR) {
			from_root.clone()
		} else if found.path.starts_with(CURRENT_SEGMENT) {
			relative_path(&next_note, &expected)
		} else {
			expected.clone()
		};
		let next = if keeps(&preferred) {
			preferred
		} else {
			from_root
		};
		let encoded = found.reference.syntax == FileRefSyntax::Markdown
			&& !body[..span.start].ends_with(ANGLE_OPEN);

		edits.push((span, if encoded { escape_url(&next) } else { next }));
	}

	if edits.is_empty() {
		return None;
	}

	edits.sort_by_key(|(span, _)| span.start);

	let mut result = body.to_string();

	for (span, text) in edits.into_iter().rev() {
		result.replace_range(span, &text);
	}

	Some(result)
}

fn folder_of(path: &str) -> &str {
	path.rfind(PATH_SEPARATOR).map_or("", |end| &path[..end])
}

fn relative_path(note_path: &str, file: &str) -> String {
	let from: Vec<&str> = folder_of(note_path)
		.split(PATH_SEPARATOR)
		.filter(|segment| !segment.is_empty())
		.collect();
	let to: Vec<&str> = file.split(PATH_SEPARATOR).collect();
	let shared = from
		.iter()
		.zip(&to)
		.take_while(|(left, right)| left == right)
		.count();

	std::iter::repeat_n(PARENT_SEGMENT, from.len() - shared)
		.chain(to[shared..].iter().copied())
		.collect::<Vec<_>>()
		.join(&PATH_SEPARATOR.to_string())
}

fn escape_url(path: &str) -> String {
	URL_ESCAPES
		.iter()
		.fold(path.to_string(), |text, (raw, escaped)| {
			text.replace(*raw, escaped)
		})
}
