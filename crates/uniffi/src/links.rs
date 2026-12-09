use crate::Engine;
use crate::records::EngineError;
use engine::links::{LinkNote, NoteIndex, ResolvedLink, link_mentions, rename_links};
use engine::source::RootReader;
use std::collections::HashMap;

#[uniffi::export]
impl Engine {
	pub fn backlinks(
		&self,
		root_path: String,
		target_path: String,
		overlay: Vec<LinkNote>,
	) -> Result<Vec<String>, EngineError> {
		Ok(self
			.inner
			.backlinks(&target_path, &overlay, &RootReader::new(root_path))?)
	}

	pub fn resolve_links(
		&self,
		overlay: Vec<LinkNote>,
		self_path: Option<String>,
		texts: Vec<String>,
	) -> Result<Vec<ResolvedLink>, EngineError> {
		Ok(self
			.inner
			.resolve_links(&overlay, self_path.as_deref(), &texts)?)
	}

	pub fn mentions(
		&self,
		root_path: String,
		target_path: String,
		overlay: Vec<LinkNote>,
	) -> Result<Vec<String>, EngineError> {
		Ok(self
			.inner
			.mentions(&target_path, &overlay, &RootReader::new(root_path))?)
	}
}

#[uniffi::export]
pub fn link_note_mentions(text: String, note: LinkNote) -> String {
	link_mentions(&text, &note)
}

#[uniffi::export]
pub fn rename_links_in_bodies(
	notes: Vec<LinkNote>,
	folders: HashMap<String, String>,
	resolve_folders: Option<HashMap<String, String>>,
	target_path: String,
	new_title: String,
	bodies: Vec<String>,
) -> Vec<String> {
	let index = NoteIndex::new(&notes);
	let resolve = resolve_folders.as_ref().unwrap_or(&folders);

	bodies
		.iter()
		.map(|body| rename_links(body, &target_path, &new_title, &index, &folders, resolve))
		.collect()
}
