use super::constants::{
	ABSOLUTE_PREFIX, ANCHOR_SEPARATOR, ANGLE_OPEN, CURRENT_SEGMENT, PARENT_SEGMENT, PATH_SEPARATOR,
	URL_ESCAPES,
};
use super::files::{file_name_of, find_file, sort_by_depth};
use super::index::parse_link_text;
use crate::attachments::is_file_link_target;
use crate::model::FileRefSyntax;
use crate::state::paths::rewrite_path;
use crate::syntax::code_segments;
use crate::syntax::file_refs::{locate, replace_spans};
use crate::syntax::normalize;
use crate::syntax::patterns::{WIKI_LINK, WIKI_LINK_TARGET_GROUP};
use std::ops::Range;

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
	let mut edits = folder_link_edits(body, change);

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

	replace_spans(body, edits)
}

pub fn moves_folder_link(link_text: &str, change: &Move<'_>) -> bool {
	moved_prefix(link_text, change).is_some()
}

fn moved_prefix(link_text: &str, change: &Move<'_>) -> Option<Range<usize>> {
	let target = link_text
		.split_once(ANCHOR_SEPARATOR)
		.map_or(link_text, |(target, _)| target);

	if is_file_link_target(target) {
		return None;
	}

	let folder = parse_link_text(target).path;
	let depth = change.from.split(PATH_SEPARATOR).count();
	let end = folder
		.match_indices(PATH_SEPARATOR)
		.map(|(position, _)| position)
		.chain([folder.len()])
		.nth(depth - 1)?;
	let start = link_text.len() - link_text.trim_start().len();

	(normalize(&folder[..end]) == normalize(change.from)).then_some(start..start + end)
}

fn folder_link_edits(body: &str, change: &Move<'_>) -> Vec<(Range<usize>, String)> {
	let code: Vec<Range<usize>> = code_segments(body)
		.into_iter()
		.map(|segment| segment.start..segment.end)
		.collect();

	WIKI_LINK
		.captures_iter(body)
		.filter_map(|captures| captures.get(WIKI_LINK_TARGET_GROUP))
		.filter(|target| !code.iter().any(|segment| segment.contains(&target.start())))
		.filter_map(|target| {
			let prefix = moved_prefix(target.as_str(), change)?;
			let span = target.start() + prefix.start..target.start() + prefix.end;

			Some((span, change.to.to_string()))
		})
		.collect()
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
