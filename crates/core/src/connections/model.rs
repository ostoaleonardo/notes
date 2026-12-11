use super::constants::{kind, pending};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum Kind {
	Root,
	Note,
	Folder,
	File,
	Tag,
	Missing,
}

impl Kind {
	pub fn as_str(self) -> &'static str {
		match self {
			Self::Root => kind::ROOT,
			Self::Note => kind::NOTE,
			Self::Folder => kind::FOLDER,
			Self::File => kind::FILE,
			Self::Tag => kind::TAG,
			Self::Missing => kind::MISSING,
		}
	}

	pub fn parse(value: &str) -> Option<Self> {
		match value {
			kind::ROOT => Some(Self::Root),
			kind::NOTE => Some(Self::Note),
			kind::FOLDER => Some(Self::Folder),
			kind::FILE => Some(Self::File),
			kind::TAG => Some(Self::Tag),
			kind::MISSING => Some(Self::Missing),
			_ => None,
		}
	}
}

#[derive(Debug, Clone, PartialEq, Eq, Hash)]
pub struct Entity {
	pub kind: Kind,
	pub id: String,
}

impl Entity {
	pub fn new(kind: Kind, id: impl Into<String>) -> Self {
		Self {
			kind,
			id: id.into(),
		}
	}
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct AttachmentFile {
	pub id: String,
	pub filename: String,
	pub folder: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NoteRecord {
	pub path: String,
	pub filename: String,
	pub title: String,
	pub folder: String,
	pub aliases: Vec<String>,
	pub tags: Vec<String>,
	pub links: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Caption {
	Text(String),
	Missing,
	Notes(u32),
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Card {
	pub entity: Entity,
	pub title: String,
	pub caption: Caption,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Section {
	pub key: &'static str,
	pub cards: Vec<Card>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Relation {
	Out,
	In,
	Both,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Satellite {
	pub card: Card,
	pub relation: Option<Relation>,
}

pub type SatelliteEntry = (Entity, Option<Relation>);

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SatellitePage {
	pub items: Vec<Satellite>,
	pub total: usize,
	pub page: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Summary {
	pub total: u32,
	pub connected: u32,
	pub percent: u32,
	pub broken_notes: u32,
	pub orphans: u32,
	pub unresolved: u32,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Pending {
	Orphans,
	Unresolved,
}

impl Pending {
	pub fn parse(value: &str) -> Option<Self> {
		match value {
			pending::ORPHANS => Some(Self::Orphans),
			pending::UNRESOLVED => Some(Self::Unresolved),
			_ => None,
		}
	}
}
