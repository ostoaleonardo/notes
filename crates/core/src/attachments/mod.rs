mod constants;

use crate::collation::SortKeys;
use crate::repository::{FsRepository, RepositoryOps};
use constants::{
	ANCHOR_SEPARATOR, CURRENT_DIRECTORY, DEFAULT_FOLDER, EXTENSION_SEPARATOR, FILE_ID_PREFIX,
	FILE_TYPES, FILE_URI_PREFIX, FOLDER_SEPARATOR, HIDDEN_PREFIX, INVALID_FOLDER_CHARS,
	NOTE_EXTENSION, PARENT_DIRECTORY, ROOT_PATH, SAME_FOLDER_PATH, URI_UNRESERVED, kind, location,
};
use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Location {
	Repository,
	SameFolder,
	Subfolder,
	Folder,
}

impl Location {
	pub fn as_str(self) -> &'static str {
		match self {
			Self::Repository => location::REPOSITORY,
			Self::SameFolder => location::SAME_FOLDER,
			Self::Subfolder => location::SUBFOLDER,
			Self::Folder => location::FOLDER,
		}
	}

	pub fn parse(text: &str) -> Self {
		match text {
			location::REPOSITORY => Self::Repository,
			location::SAME_FOLDER => Self::SameFolder,
			location::SUBFOLDER => Self::Subfolder,
			_ => Self::Folder,
		}
	}
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AttachmentSetting {
	pub location: Location,
	pub folder_name: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AttachmentEntry {
	pub uri: String,
	pub filename: String,
	pub folder: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FileRow {
	pub id: String,
	pub uri: String,
	pub folder: String,
	pub filename: String,
	pub name: String,
	pub extension: String,
	pub kind: String,
	pub mime_type: String,
}

pub fn sanitize_folder_name(name: &str) -> String {
	let clean: String = name
		.chars()
		.filter(|character| !INVALID_FOLDER_CHARS.contains(character))
		.collect();
	let clean = clean.trim();

	if clean.is_empty() || clean == CURRENT_DIRECTORY || clean == PARENT_DIRECTORY {
		DEFAULT_FOLDER.to_string()
	} else {
		clean.to_string()
	}
}

pub fn decode_path(path: &str) -> AttachmentSetting {
	let default = || DEFAULT_FOLDER.to_string();

	match path {
		ROOT_PATH => AttachmentSetting {
			location: Location::Repository,
			folder_name: default(),
		},
		SAME_FOLDER_PATH => AttachmentSetting {
			location: Location::SameFolder,
			folder_name: default(),
		},
		_ => match path.strip_prefix(SAME_FOLDER_PATH) {
			Some(rest) => AttachmentSetting {
				location: Location::Subfolder,
				folder_name: sanitize_folder_name(rest),
			},
			None => AttachmentSetting {
				location: Location::Folder,
				folder_name: sanitize_folder_name(path),
			},
		},
	}
}

pub fn encode_path(setting: &AttachmentSetting) -> String {
	let name = sanitize_folder_name(&setting.folder_name);

	match setting.location {
		Location::Repository => ROOT_PATH.to_string(),
		Location::SameFolder => SAME_FOLDER_PATH.to_string(),
		Location::Subfolder => format!("{SAME_FOLDER_PATH}{name}"),
		Location::Folder => name,
	}
}

fn join_path(folder: &str, name: &str) -> String {
	if folder.is_empty() {
		name.to_string()
	} else {
		format!("{folder}{FOLDER_SEPARATOR}{name}")
	}
}

pub fn resolve_target(setting: &AttachmentSetting, note_folder: &str) -> String {
	match setting.location {
		Location::Repository => String::new(),
		Location::SameFolder => note_folder.to_string(),
		Location::Subfolder => join_path(note_folder, &setting.folder_name),
		Location::Folder => setting.folder_name.clone(),
	}
}

pub fn is_attachment_entry(name: &str, is_directory: bool) -> bool {
	!name.starts_with(HIDDEN_PREFIX)
		&& (is_directory || !name.to_lowercase().ends_with(NOTE_EXTENSION))
}

fn file_uri(path: &str) -> String {
	let encoded: String = path
		.bytes()
		.map(|byte| {
			if byte.is_ascii_alphanumeric() || URI_UNRESERVED.contains(&byte) {
				char::from(byte).to_string()
			} else {
				format!("%{byte:02X}")
			}
		})
		.collect();

	format!("{FILE_URI_PREFIX}{encoded}")
}

fn join(folder: &str, name: &str) -> String {
	if folder.is_empty() {
		name.to_string()
	} else {
		format!("{folder}{FOLDER_SEPARATOR}{name}")
	}
}

fn walk(repository: &FsRepository, root: &str, folder: &str, found: &mut Vec<AttachmentEntry>) {
	for entry in repository.list_dir(folder).unwrap_or_default() {
		if !is_attachment_entry(&entry.name, entry.is_dir) {
			continue;
		}

		if entry.is_dir {
			walk(repository, root, &join(folder, &entry.name), found);
		} else {
			found.push(AttachmentEntry {
				uri: file_uri(&join(root, &join(folder, &entry.name))),
				folder: folder.to_string(),
				filename: entry.name,
			});
		}
	}
}

pub fn list_entries(root_path: &str) -> Vec<AttachmentEntry> {
	let root = root_path.trim_end_matches(FOLDER_SEPARATOR);
	let mut found = Vec::new();

	walk(&FsRepository::new(root_path), root, "", &mut found);

	found
}

fn extension_of(filename: &str) -> Option<&str> {
	filename
		.rfind(EXTENSION_SEPARATOR)
		.map(|dot| &filename[dot + EXTENSION_SEPARATOR.len_utf8()..])
}

fn file_type(filename: &str) -> Option<&'static (&'static str, &'static str, &'static str)> {
	let extension = extension_of(filename)?.to_lowercase();

	FILE_TYPES.iter().find(|(known, _, _)| *known == extension)
}

pub fn file_kind(filename: &str) -> Option<&'static str> {
	file_type(filename).map(|(_, file_kind, _)| *file_kind)
}

pub fn is_file_link_target(link_text: &str) -> bool {
	link_text
		.split(ANCHOR_SEPARATOR)
		.next()
		.is_some_and(|name| file_kind(name.trim()).is_some())
}

pub fn file_rows(entries: &[AttachmentEntry], sort_keys: &SortKeys) -> Vec<FileRow> {
	let mut keyed: Vec<(String, String, FileRow)> = entries
		.iter()
		.filter_map(|entry| {
			let (extension, file_kind, mime_type) = file_type(&entry.filename)?;
			let name = &entry.filename[..entry.filename.len() - extension.len() - 1];
			let row = FileRow {
				id: format!("{FILE_ID_PREFIX}{}", entry.uri),
				uri: entry.uri.clone(),
				folder: entry.folder.clone(),
				filename: entry.filename.clone(),
				name: name.to_string(),
				extension: extension.to_uppercase(),
				kind: file_kind.to_string(),
				mime_type: mime_type.to_string(),
			};

			Some((sort_keys.key(name), sort_keys.key(&entry.folder), row))
		})
		.collect();

	keyed.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.cmp(&b.1)));
	keyed.into_iter().map(|(_, _, row)| row).collect()
}

pub fn media_entries(entries: &[AttachmentEntry]) -> Vec<AttachmentEntry> {
	let mut seen = HashSet::new();

	entries
		.iter()
		.filter(|entry| file_kind(&entry.filename).is_some_and(|found| found != kind::TEXT))
		.filter(|entry| seen.insert(entry.filename.as_str()))
		.cloned()
		.collect()
}

pub fn find_file_index<'a>(
	files: impl IntoIterator<Item = (&'a str, &'a str)>,
	target: &str,
) -> Option<usize> {
	let wanted = format!("{FOLDER_SEPARATOR}{}", target.trim().to_lowercase());

	files.into_iter().position(|(folder, filename)| {
		format!("{FOLDER_SEPARATOR}{}", join_path(folder, filename))
			.to_lowercase()
			.ends_with(&wanted)
	})
}
