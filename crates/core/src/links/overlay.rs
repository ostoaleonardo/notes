use super::constants::PATH_SEPARATOR;
use super::index::{FolderPathByNote, LinkNote};
use std::collections::HashMap;

pub fn apply_overlay(
	notes: &mut Vec<LinkNote>,
	folders: &mut FolderPathByNote,
	overlay: &[LinkNote],
) {
	let positions: HashMap<String, usize> = notes
		.iter()
		.enumerate()
		.map(|(position, note)| (note.path.clone(), position))
		.collect();

	for note in overlay {
		folders.insert(note.path.clone(), folder_of(&note.path).to_string());

		match positions.get(&note.path) {
			Some(&position) => notes[position] = note.clone(),
			None => notes.push(note.clone()),
		}
	}
}

pub fn link_names(note: &LinkNote) -> Vec<String> {
	std::iter::once(&note.title)
		.chain(&note.aliases)
		.filter(|name| !name.trim().is_empty())
		.cloned()
		.collect()
}

fn folder_of(path: &str) -> &str {
	path.rfind(PATH_SEPARATOR).map_or("", |cut| &path[..cut])
}
