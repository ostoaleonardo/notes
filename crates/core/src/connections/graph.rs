use super::constants::{
	ANCHOR_SEPARATOR, EXTENSION_SEPARATOR, FILE_EXTENSIONS, FOLDER_SEPARATOR, MISSING_PREFIX,
	NOTE_EXTENSION,
};
use super::model::{AttachmentFile, NoteRecord};
use crate::collation::SortKeys;
use crate::links::{FolderPathByNote, LinkNote, NoteIndex};
use std::collections::{HashMap, HashSet};

pub enum Target {
	Note(usize),
	Missing(String),
}

pub struct NoteNode {
	pub path: String,
	pub folder: String,
	pub title: String,
	pub key: String,
	pub tags: Vec<String>,
	pub outgoing: Vec<Target>,
	pub files: Vec<usize>,
}

pub struct FileNode {
	pub id: String,
	pub filename: String,
	pub folder: String,
	pub key: String,
}

pub struct Unresolved {
	pub id: String,
	pub title: String,
	pub sources: Vec<usize>,
}

#[derive(Default)]
pub struct Children {
	pub folders: Vec<String>,
	pub notes: Vec<usize>,
	pub files: Vec<usize>,
}

pub struct Graph {
	pub root_name: String,
	pub notes: Vec<NoteNode>,
	pub by_path: HashMap<String, usize>,
	pub incoming: Vec<Vec<usize>>,
	pub unresolved: HashMap<String, Unresolved>,
	pub tag_notes: HashMap<String, Vec<usize>>,
	pub files: Vec<FileNode>,
	pub file_by_id: HashMap<String, usize>,
	pub file_notes: Vec<Vec<usize>>,
	pub folder_counts: HashMap<String, u32>,
	pub folders: HashSet<String>,
	pub children: HashMap<String, Children>,
}

pub fn is_file_link_target(link_text: &str) -> bool {
	file_link_name(link_text).is_some_and(has_known_extension)
}

fn file_link_name(link_text: &str) -> Option<&str> {
	link_text.split(ANCHOR_SEPARATOR).next().map(str::trim)
}

fn has_known_extension(name: &str) -> bool {
	name.rfind(EXTENSION_SEPARATOR).is_some_and(|dot| {
		let extension = name[dot + EXTENSION_SEPARATOR.len_utf8()..].to_lowercase();
		FILE_EXTENSIONS.contains(&extension.as_str())
	})
}

fn find_file_by_target(files: &[FileNode], target: &str) -> Option<usize> {
	let wanted = format!("{FOLDER_SEPARATOR}{}", target.trim().to_lowercase());

	files.iter().position(|file| {
		let full = if file.folder.is_empty() {
			format!("{FOLDER_SEPARATOR}{}", file.filename)
		} else {
			format!(
				"{FOLDER_SEPARATOR}{}{FOLDER_SEPARATOR}{}",
				file.folder, file.filename
			)
		};

		full.to_lowercase().ends_with(&wanted)
	})
}

pub fn display_title(record: &NoteRecord) -> String {
	if record.title.is_empty() {
		record
			.filename
			.strip_suffix(NOTE_EXTENSION)
			.unwrap_or(&record.filename)
			.to_string()
	} else {
		record.title.clone()
	}
}

pub fn ancestors(folder: &str) -> Vec<String> {
	let segments: Vec<&str> = folder
		.split(FOLDER_SEPARATOR)
		.filter(|segment| !segment.is_empty())
		.collect();

	(0..segments.len())
		.map(|index| segments[..=index].join(&FOLDER_SEPARATOR.to_string()))
		.collect()
}

fn unique_tags(tags: &[String]) -> Vec<String> {
	let mut seen = HashSet::new();

	tags.iter()
		.filter(|tag| seen.insert((*tag).clone()))
		.cloned()
		.collect()
}

impl Graph {
	pub fn build(
		records: &[NoteRecord],
		attachments: &[AttachmentFile],
		root_name: &str,
		keys: &SortKeys,
	) -> Self {
		let link_notes: Vec<LinkNote> = records
			.iter()
			.map(|record| LinkNote {
				path: record.path.clone(),
				title: record.title.clone(),
				aliases: record.aliases.clone(),
			})
			.collect();

		let folders: FolderPathByNote = records
			.iter()
			.map(|record| (record.path.clone(), record.folder.clone()))
			.collect();

		let resolver = NoteIndex::new(&link_notes);

		let files: Vec<FileNode> = attachments
			.iter()
			.map(|file| FileNode {
				id: file.id.clone(),
				filename: file.filename.clone(),
				folder: file.folder.clone(),
				key: keys.key(&file.filename),
			})
			.collect();

		let mut graph = Self {
			root_name: root_name.to_string(),
			notes: Vec::with_capacity(records.len()),
			by_path: HashMap::with_capacity(records.len()),
			incoming: vec![Vec::new(); records.len()],
			unresolved: HashMap::new(),
			tag_notes: HashMap::new(),
			file_by_id: files
				.iter()
				.enumerate()
				.map(|(position, file)| (file.id.clone(), position))
				.collect(),
			file_notes: vec![Vec::new(); files.len()],
			files,
			folder_counts: HashMap::new(),
			folders: HashSet::new(),
			children: HashMap::new(),
		};

		for (position, record) in records.iter().enumerate() {
			let (outgoing, linked_files) =
				graph.resolve_note(position, record, &resolver, &link_notes, &folders);
			let title = display_title(record);

			graph.by_path.insert(record.path.clone(), position);
			graph.notes.push(NoteNode {
				path: record.path.clone(),
				folder: record.folder.clone(),
				key: keys.key(&title),
				title,
				tags: unique_tags(&record.tags),
				outgoing,
				files: linked_files,
			});
		}

		graph.index_tags();
		graph.index_folders();

		graph
	}

	fn resolve_note(
		&mut self,
		position: usize,
		record: &NoteRecord,
		resolver: &NoteIndex<'_>,
		link_notes: &[LinkNote],
		folders: &FolderPathByNote,
	) -> (Vec<Target>, Vec<usize>) {
		let mut seen: HashSet<String> = HashSet::new();
		let mut outgoing = Vec::new();

		for text in &record.links {
			let found = resolver.resolve(text, folders, Some(&record.path));
			let name = found.target.trim();

			if found.note == Some(position) || name.is_empty() {
				continue;
			}

			if found.note.is_none() && is_file_link_target(name) {
				continue;
			}

			match found.note {
				Some(target) => {
					if seen.insert(link_notes[target].path.clone()) {
						self.incoming[target].push(position);
						outgoing.push(Target::Note(target));
					}
				}
				None => {
					let key = format!("{MISSING_PREFIX}{}", name.to_lowercase());

					if seen.insert(key.clone()) {
						let entry =
							self.unresolved
								.entry(key.clone())
								.or_insert_with(|| Unresolved {
									id: key.clone(),
									title: name.to_string(),
									sources: Vec::new(),
								});

						entry.sources.push(position);
						outgoing.push(Target::Missing(key));
					}
				}
			}
		}

		(outgoing, self.file_references(position, &record.links))
	}

	fn file_references(&mut self, position: usize, links: &[String]) -> Vec<usize> {
		if self.files.is_empty() {
			return Vec::new();
		}

		let mut targets: Vec<&str> = Vec::new();

		for text in links {
			let Some(name) = file_link_name(text) else {
				continue;
			};
			let target = text.split(ANCHOR_SEPARATOR).next().unwrap_or(name);

			if has_known_extension(name) && !targets.contains(&target) {
				targets.push(target);
			}
		}

		let mut found: Vec<usize> = Vec::new();

		for target in targets {
			if let Some(file) = find_file_by_target(&self.files, target)
				&& !found.contains(&file)
			{
				found.push(file);
				self.file_notes[file].push(position);
			}
		}

		found
	}

	fn index_tags(&mut self) {
		for (position, note) in self.notes.iter().enumerate() {
			for tag in &note.tags {
				self.tag_notes
					.entry(tag.clone())
					.or_default()
					.push(position);
			}
		}
	}

	fn index_folders(&mut self) {
		let register = |graph_children: &mut HashMap<String, Children>,
		                folders: &mut HashSet<String>,
		                folder: &str| {
			let mut parent = String::new();

			for id in ancestors(folder) {
				if folders.insert(id.clone()) {
					graph_children
						.entry(parent.clone())
						.or_default()
						.folders
						.push(id.clone());
				}

				parent = id;
			}
		};

		for (position, note) in self.notes.iter().enumerate() {
			register(&mut self.children, &mut self.folders, &note.folder);
			self.children
				.entry(note.folder.clone())
				.or_default()
				.notes
				.push(position);

			for id in ancestors(&note.folder) {
				*self.folder_counts.entry(id).or_default() += 1;
			}
		}

		for (position, file) in self.files.iter().enumerate() {
			register(&mut self.children, &mut self.folders, &file.folder);
			self.children
				.entry(file.folder.clone())
				.or_default()
				.files
				.push(position);
		}
	}
}
