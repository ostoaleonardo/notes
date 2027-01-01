use super::constants::{CURRENT_SEGMENT, PARENT_SEGMENT, PATH_SEPARATOR};
use crate::attachments::{constants::kind, file_kind};
use crate::syntax::normalize;

pub fn file_name_of(reference: &str) -> String {
	let path = clean_path(reference);

	normalize(name_of(&path))
}

pub fn find_file<'a>(
	note_path: &str,
	reference: &str,
	candidates: &'a [String],
) -> Option<&'a str> {
	let from_root = clean_path(reference);
	let from_note = if reference.starts_with(PATH_SEPARATOR) {
		from_root.clone()
	} else {
		let folder = note_path
			.rfind(PATH_SEPARATOR)
			.map_or("", |end| &note_path[..end]);

		clean_path(&format!("{folder}{PATH_SEPARATOR}{reference}"))
	};
	let exact = |wanted: &str| candidates.iter().find(|path| *path == wanted);
	let is_bare_name = !reference.contains(PATH_SEPARATOR);

	exact(&from_note)
		.or_else(|| exact(&from_root))
		.or_else(|| {
			candidates.iter().find(|path| {
				is_bare_name
					&& name_of(path) == reference
					&& file_kind(reference).is_some_and(|found| found != kind::TEXT)
			})
		})
		.or_else(|| find_ignoring_case(&from_note, &from_root, is_bare_name, candidates))
		.map(String::as_str)
}

fn find_ignoring_case<'a>(
	from_note: &str,
	from_root: &str,
	is_bare_name: bool,
	candidates: &'a [String],
) -> Option<&'a String> {
	let targets = [normalize(from_note), normalize(from_root)];
	let ending = format!("{PATH_SEPARATOR}{}", targets[1]);

	candidates
		.iter()
		.find(|path| targets.contains(&normalize(path)))
		.or_else(|| {
			candidates
				.iter()
				.find(|path| is_bare_name || normalize(path).ends_with(&ending))
		})
}

pub fn sort_by_depth(paths: &mut [String]) {
	paths.sort_by_cached_key(|path| (path.matches(PATH_SEPARATOR).count(), path.clone()));
}

fn clean_path(path: &str) -> String {
	let mut segments: Vec<&str> = Vec::new();

	for segment in path.split(PATH_SEPARATOR) {
		match segment {
			PARENT_SEGMENT => {
				segments.pop();
			}
			"" | CURRENT_SEGMENT => {}
			_ => segments.push(segment),
		}
	}

	segments.join(&PATH_SEPARATOR.to_string())
}

fn name_of(path: &str) -> &str {
	path.rsplit(PATH_SEPARATOR).next().unwrap_or(path)
}
