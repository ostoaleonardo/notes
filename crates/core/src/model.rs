use crate::constants::NOTE_PATH_SEPARATOR;
use crate::syntax::constants::{HTML_SYNTAX, MARKDOWN_SYNTAX, WIKI_SYNTAX};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Tag {
	pub name: String,
	pub inline: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Property {
	pub key: String,
	pub value: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Link {
	pub text: String,
	pub name: String,
	pub anchor_name: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FileRefSyntax {
	Wiki,
	Markdown,
	Html,
}

impl FileRefSyntax {
	pub fn as_str(self) -> &'static str {
		match self {
			Self::Wiki => WIKI_SYNTAX,
			Self::Markdown => MARKDOWN_SYNTAX,
			Self::Html => HTML_SYNTAX,
		}
	}
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FileRef {
	pub syntax: FileRefSyntax,
	pub target: String,
	pub name: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct FileReferrer {
	pub path: String,
	pub name: String,
	pub modified: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LocalizedBody {
	pub text: String,
	pub uris: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Retarget {
	pub path: String,
	pub text: String,
	pub modified: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub struct NoteRef {
	pub folder_path: String,
	pub filename: String,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ParsedNote {
	pub tags: Vec<Tag>,
	pub links: Vec<Link>,
	pub markdown_links: Vec<String>,
	pub file_refs: Vec<FileRef>,
	pub properties: Vec<Property>,
	pub frontmatter: Option<String>,
	pub invalid_frontmatter: bool,
	pub content: String,
}

#[derive(Debug, Clone)]
pub struct NoteInput {
	pub filename: String,
	pub modified: i64,
	pub size: i64,
	pub text: String,
	pub created: Option<i64>,
}

#[derive(Debug, Clone)]
pub struct IndexedNote {
	pub input: NoteInput,
	pub parsed: ParsedNote,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ScannedFile {
	pub filename: String,
	pub modified: i64,
	pub size: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SourceFile {
	pub filename: String,
	pub modified: i64,
	pub size: i64,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NoteFile {
	pub folder_path: String,
	pub filename: String,
	pub modified: i64,
	pub size: i64,
}

impl NoteFile {
	pub fn new(folder_path: &str, file: &SourceFile) -> Self {
		Self {
			folder_path: folder_path.to_string(),
			filename: file.filename.clone(),
			modified: file.modified,
			size: file.size,
		}
	}

	pub fn path(&self) -> String {
		note_path(&self.folder_path, &self.filename)
	}
}

pub fn note_path(folder_path: &str, filename: &str) -> String {
	if folder_path.is_empty() {
		filename.to_string()
	} else {
		format!("{folder_path}{NOTE_PATH_SEPARATOR}{filename}")
	}
}

impl From<&SourceFile> for ScannedFile {
	fn from(file: &SourceFile) -> Self {
		Self {
			filename: file.filename.clone(),
			modified: file.modified,
			size: file.size,
		}
	}
}

impl NoteInput {
	pub fn from_file(file: &SourceFile, text: String) -> Self {
		Self {
			filename: file.filename.clone(),
			modified: file.modified,
			size: file.size,
			text,
			created: None,
		}
	}
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct SyncStats {
	pub total: u32,
	pub added: u32,
	pub updated: u32,
	pub removed: u32,
	pub unchanged: u32,
	pub unreadable: u32,
	pub scan_ms: u64,
	pub read_ms: u64,
	pub parse_ms: u64,
	pub write_ms: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FileMeta {
	pub modified: i64,
	pub size: i64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct ReconcilePlan {
	pub changed: Vec<u32>,
	pub removed: Vec<String>,
	pub added: u32,
	pub updated: u32,
	pub unchanged: u32,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct BatchStats {
	pub notes: u32,
	pub parse_ms: u64,
	pub write_ms: u64,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct IndexedNotes {
	pub folder_paths: Vec<String>,
	pub filenames: Vec<String>,
	pub modified: Vec<i64>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum Value {
	Null,
	Integer(i64),
	Real(f64),
	Text(String),
}

#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct QueryResult {
	pub columns: Vec<String>,
	pub rows: Vec<Vec<Value>>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct FileStamp {
	pub modified: i64,
	pub size: i64,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum SaveOutcome {
	Saved(FileStamp),
	Conflict { disk_modified: i64 },
	Missing,
	Failed(String),
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct SaveRequest {
	pub filename: String,
	pub text: String,
	pub expected_modified: Option<i64>,
}
