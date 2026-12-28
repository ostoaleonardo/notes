use super::index::{FolderPathByNote, LinkNote, NameMaps, NoteIndex};
use super::overlay::apply_overlay;

pub struct LinkCatalog {
	notes: Vec<LinkNote>,
	folders: FolderPathByNote,
	names: NameMaps,
}

impl LinkCatalog {
	pub fn new(notes: Vec<LinkNote>, folders: FolderPathByNote) -> Self {
		let names = NameMaps::new(&notes);

		Self {
			notes,
			folders,
			names,
		}
	}

	pub fn with_overlay(&self, overlay: &[LinkNote]) -> Self {
		let mut notes = self.notes.clone();
		let mut folders = self.folders.clone();

		apply_overlay(&mut notes, &mut folders, overlay);

		Self::new(notes, folders)
	}

	pub fn index(&self) -> NoteIndex<'_> {
		NoteIndex::prepared(&self.notes, &self.names)
	}

	pub fn notes(&self) -> &[LinkNote] {
		&self.notes
	}

	pub fn folders(&self) -> &FolderPathByNote {
		&self.folders
	}
}
