use crate::constants::ERROR_PROPERTIES_NOT_OBJECT;
use engine::embeds::EmbedSource;
use engine::error::ErrorCode;
use engine::headings::{HeadingPlan, HeadingRename};
use engine::links::{LinkNote, OutgoingLink, ResolvedLink};
use engine::merge::{NoteMerge, NoteParts};
use engine::model::{self, FileStamp, IndexedNotes, SaveRequest, SourceFile, SyncStats};
use engine::repository::{DirEntry, MoveResult};
use engine::syntax::{Decomposed, NoteFields};

#[derive(uniffi::Enum)]
pub enum SaveReport {
	Saved { stamp: FileStamp },
	Conflict { disk_modified: i64 },
	Missing,
	Failed { message: String },
}

#[derive(uniffi::Record)]
pub struct NoteFieldsRequest {
	pub tags: Vec<String>,
	pub properties_json: String,
	pub invalid_frontmatter: Option<String>,
	pub raw_frontmatter: Option<String>,
}

#[derive(uniffi::Record)]
pub struct DecomposeReport {
	pub body: String,
	pub tags: Option<Vec<String>>,
	pub properties_json: Option<String>,
	pub invalid_frontmatter: Option<String>,
	pub raw_frontmatter: Option<String>,
}

#[derive(uniffi::Record)]
pub struct QueryReport {
	pub columns: Vec<String>,
	pub rows: Vec<Vec<Value>>,
}

#[derive(uniffi::Enum)]
pub enum Value {
	Null,
	Integer { value: i64 },
	Real { value: f64 },
	Text { value: String },
}

#[derive(Debug, thiserror::Error, uniffi::Error)]
pub enum EngineError {
	#[error("{reason}")]
	Busy { reason: String },
	#[error("{reason}")]
	Database { reason: String },
	#[error("{reason}")]
	Collation { reason: String },
	#[error("{reason}")]
	Io { reason: String },
	#[error("{reason}")]
	AlreadyExists { reason: String },
	#[error("{reason}")]
	InvalidName { reason: String },
	#[error("{reason}")]
	InvalidQuery { reason: String },
}

impl From<engine::error::Error> for EngineError {
	fn from(error: engine::error::Error) -> Self {
		let report = error.report();

		match report.code {
			ErrorCode::Busy => Self::Busy {
				reason: report.message,
			},
			ErrorCode::Database => Self::Database {
				reason: report.message,
			},
			ErrorCode::Collation => Self::Collation {
				reason: report.message,
			},
			ErrorCode::Io => Self::Io {
				reason: report.message,
			},
			ErrorCode::AlreadyExists => Self::AlreadyExists {
				reason: report.message,
			},
			ErrorCode::InvalidName => Self::InvalidName {
				reason: report.message,
			},
			ErrorCode::InvalidQuery => Self::InvalidQuery {
				reason: report.message,
			},
		}
	}
}

impl From<model::QueryResult> for QueryReport {
	fn from(result: model::QueryResult) -> Self {
		Self {
			columns: result.columns,
			rows: result
				.rows
				.into_iter()
				.map(|row| row.into_iter().map(Value::from).collect())
				.collect(),
		}
	}
}

impl From<model::Value> for Value {
	fn from(value: model::Value) -> Self {
		match value {
			model::Value::Null => Self::Null,
			model::Value::Integer(value) => Self::Integer { value },
			model::Value::Real(value) => Self::Real { value },
			model::Value::Text(value) => Self::Text { value },
		}
	}
}

impl From<Value> for model::Value {
	fn from(value: Value) -> Self {
		match value {
			Value::Null => Self::Null,
			Value::Integer { value } => Self::Integer(value),
			Value::Real { value } => Self::Real(value),
			Value::Text { value } => Self::Text(value),
		}
	}
}

impl From<uniffi::UnexpectedUniFFICallbackError> for EngineError {
	fn from(error: uniffi::UnexpectedUniFFICallbackError) -> Self {
		Self::Io {
			reason: error.to_string(),
		}
	}
}

impl From<EngineError> for engine::error::Error {
	fn from(error: EngineError) -> Self {
		let reason = match error {
			EngineError::Busy { reason }
			| EngineError::Database { reason }
			| EngineError::Collation { reason }
			| EngineError::Io { reason }
			| EngineError::AlreadyExists { reason }
			| EngineError::InvalidName { reason }
			| EngineError::InvalidQuery { reason } => reason,
		};

		Self::Io(std::io::Error::other(reason))
	}
}

impl From<model::SaveOutcome> for SaveReport {
	fn from(outcome: model::SaveOutcome) -> Self {
		match outcome {
			model::SaveOutcome::Saved(stamp) => Self::Saved { stamp },
			model::SaveOutcome::Conflict { disk_modified } => Self::Conflict { disk_modified },
			model::SaveOutcome::Missing => Self::Missing,
			model::SaveOutcome::Failed(message) => Self::Failed { message },
		}
	}
}

impl TryFrom<NoteFieldsRequest> for NoteFields {
	type Error = EngineError;

	fn try_from(record: NoteFieldsRequest) -> Result<Self, Self::Error> {
		let properties = match serde_json::from_str(&record.properties_json) {
			Ok(serde_json::Value::Object(map)) => map,
			_ => {
				return Err(EngineError::Io {
					reason: ERROR_PROPERTIES_NOT_OBJECT.to_string(),
				});
			}
		};

		Ok(Self {
			tags: record.tags,
			properties,
			invalid_frontmatter: record.invalid_frontmatter,
			raw_frontmatter: record.raw_frontmatter,
		})
	}
}

impl From<Decomposed> for DecomposeReport {
	fn from(parts: Decomposed) -> Self {
		Self {
			body: parts.body,
			tags: parts.tags,
			properties_json: parts
				.properties
				.map(|map| serde_json::Value::Object(map).to_string()),
			invalid_frontmatter: parts.invalid_frontmatter,
			raw_frontmatter: parts.raw_frontmatter,
		}
	}
}

#[derive(uniffi::Enum)]
pub enum MoveReport {
	Moved { stamp: FileStamp },
	TargetExists,
	SourceMissing,
}

impl From<engine::ops::MoveOutcome> for MoveReport {
	fn from(outcome: engine::ops::MoveOutcome) -> Self {
		match outcome {
			engine::ops::MoveOutcome::Moved(stamp) => Self::Moved { stamp },
			engine::ops::MoveOutcome::TargetExists => Self::TargetExists,
			engine::ops::MoveOutcome::SourceMissing => Self::SourceMissing,
		}
	}
}

#[uniffi::remote(Record)]
pub struct ResolvedLink {
	pub path: Option<String>,
	pub target: String,
	pub anchor: String,
}

#[uniffi::remote(Record)]
pub struct EmbedSource {
	pub target: String,
	pub path: String,
	pub title: String,
	pub anchor: String,
	pub text: String,
}

#[uniffi::remote(Record)]
pub struct HeadingRename {
	pub from: String,
	pub to: String,
}

#[uniffi::remote(Record)]
pub struct HeadingPlan {
	pub renames: Vec<HeadingRename>,
	pub rewritten: Option<String>,
}

#[uniffi::remote(Record)]
pub struct OutgoingLink {
	pub key: String,
	pub path: Option<String>,
	pub title: String,
}

#[uniffi::remote(Record)]
pub struct LinkNote {
	pub path: String,
	pub title: String,
	pub aliases: Vec<String>,
}

#[uniffi::remote(Record)]
pub struct SourceFile {
	pub filename: String,
	pub modified: i64,
	pub size: i64,
}

#[uniffi::remote(Record)]
pub struct FileStamp {
	pub modified: i64,
	pub size: i64,
}

#[uniffi::remote(Record)]
pub struct SaveRequest {
	pub filename: String,
	pub text: String,
	pub expected_modified: Option<i64>,
}

#[uniffi::remote(Record)]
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

#[uniffi::remote(Record)]
pub struct IndexedNotes {
	pub folder_paths: Vec<String>,
	pub filenames: Vec<String>,
	pub modified: Vec<i64>,
}

#[uniffi::remote(Record)]
pub struct DirEntry {
	pub name: String,
	pub is_dir: bool,
}

#[uniffi::remote(Enum)]
pub enum MoveResult {
	Moved,
	TargetExists,
	SourceMissing,
}

#[derive(uniffi::Record)]
pub struct VersionRequest {
	pub title: String,
	pub content: String,
	pub max_versions: Option<u32>,
	pub max_age_ms: Option<i64>,
}

#[derive(uniffi::Record)]
pub struct MoveRequest {
	pub filename: String,
	pub from_path: String,
	pub to_path: String,
}

#[derive(uniffi::Record)]
pub struct TemplateSaveRequest {
	pub folder_path: String,
	pub filename: String,
	pub title: Option<String>,
	pub text: String,
}

#[derive(uniffi::Enum)]
pub enum TemplateReport {
	Saved {
		filename: String,
		path: String,
		modified: i64,
	},
	DuplicateTitle,
	Missing,
}

#[derive(uniffi::Record)]
pub struct RenameRequest {
	pub from: String,
	pub to: String,
	pub text: String,
	pub from_path: String,
	pub to_path: String,
}

#[derive(uniffi::Record)]
pub struct NotePartsRecord {
	pub body: String,
	pub tags: Vec<String>,
	pub properties_json: String,
	pub raw_frontmatter: Option<String>,
	pub invalid_frontmatter: Option<String>,
}

#[derive(uniffi::Record)]
pub struct MergeReport {
	pub parts: NotePartsRecord,
	pub lost_text: bool,
}

impl From<NotePartsRecord> for NoteParts {
	fn from(record: NotePartsRecord) -> Self {
		Self {
			body: record.body,
			tags: record.tags,
			properties_json: record.properties_json,
			raw_frontmatter: record.raw_frontmatter,
			invalid_frontmatter: record.invalid_frontmatter,
		}
	}
}

impl From<NoteParts> for NotePartsRecord {
	fn from(parts: NoteParts) -> Self {
		Self {
			body: parts.body,
			tags: parts.tags,
			properties_json: parts.properties_json,
			raw_frontmatter: parts.raw_frontmatter,
			invalid_frontmatter: parts.invalid_frontmatter,
		}
	}
}

impl From<NoteMerge> for MergeReport {
	fn from(merge: NoteMerge) -> Self {
		Self {
			parts: merge.parts.into(),
			lost_text: merge.lost_text,
		}
	}
}

#[derive(uniffi::Record)]
pub struct BlockReport {
	pub start: u64,
	pub end: u64,
	pub first_line: u64,
	pub line_count: u64,
	pub forced: bool,
	pub footnotes: Vec<FootnoteUseReport>,
}

#[derive(uniffi::Record)]
pub struct FootnoteUseReport {
	pub index: u64,
	pub before: u64,
}

#[derive(uniffi::Record)]
pub struct FootnoteReport {
	pub label: String,
	pub references: u64,
	pub first_block: u64,
}

#[derive(uniffi::Record)]
pub struct DefinitionReport {
	pub footnote: bool,
	pub start: u64,
	pub end: u64,
}

#[derive(uniffi::Record)]
pub struct BlockIndexReport {
	pub body_start: u64,
	pub blocks: Vec<BlockReport>,
	pub definitions: Vec<DefinitionReport>,
	pub footnotes: Vec<FootnoteReport>,
	pub headings: Vec<HeadingLocationReport>,
}

#[derive(uniffi::Record)]
pub struct HeadingReport {
	pub level: u64,
	pub text: String,
}

#[derive(uniffi::Record)]
pub struct HeadingLocationReport {
	pub level: u64,
	pub text: String,
	pub block: u64,
}

impl From<engine::syntax::BlockIndex> for BlockIndexReport {
	fn from(index: engine::syntax::BlockIndex) -> Self {
		Self {
			body_start: index.body_start as u64,
			blocks: index
				.blocks
				.into_iter()
				.map(|block| BlockReport {
					start: block.start as u64,
					end: block.end as u64,
					first_line: block.first_line as u64,
					line_count: block.line_count as u64,
					forced: block.forced,
					footnotes: block
						.footnotes
						.into_iter()
						.map(|used| FootnoteUseReport {
							index: used.footnote as u64,
							before: used.before as u64,
						})
						.collect(),
				})
				.collect(),
			definitions: index
				.definitions
				.into_iter()
				.map(|definition| DefinitionReport {
					footnote: definition.kind == engine::syntax::DefinitionKind::Footnote,
					start: definition.start as u64,
					end: definition.end as u64,
				})
				.collect(),
			footnotes: index
				.footnotes
				.into_iter()
				.map(|footnote| FootnoteReport {
					label: footnote.label,
					references: footnote.references as u64,
					first_block: footnote.first_block as u64,
				})
				.collect(),
			headings: index
				.headings
				.into_iter()
				.map(|heading| HeadingLocationReport {
					level: heading.level as u64,
					text: heading.text,
					block: heading.block as u64,
				})
				.collect(),
		}
	}
}

#[derive(uniffi::Record)]
pub struct SpanColumnsReport {
	pub starts: Vec<u64>,
	pub lengths: Vec<u64>,
}

#[derive(uniffi::Record)]
pub struct BlockColumnReport {
	pub spans: SpanColumnsReport,
	pub first_lines: Vec<u64>,
	pub line_counts: Vec<u64>,
	pub forced: Vec<u64>,
}

#[derive(uniffi::Record)]
pub struct BlockColumnsReport {
	pub version: u64,
	pub body_start: u64,
	pub blocks: BlockColumnReport,
	pub footnotes: u64,
}

#[derive(uniffi::Record)]
pub struct WindowFootnoteReport {
	pub index: u64,
	pub label: String,
	pub before: u64,
}

#[derive(uniffi::Record)]
pub struct ReadWindowReport {
	pub text: String,
	pub footnotes: Vec<WindowFootnoteReport>,
}

#[derive(uniffi::Record)]
pub struct ReadHeadingReport {
	pub block: u64,
	pub text: String,
	pub index_in_block: u64,
	pub occurrence: u64,
}

impl From<engine::syntax::ReadWindow> for ReadWindowReport {
	fn from(window: engine::syntax::ReadWindow) -> Self {
		Self {
			text: window.text,
			footnotes: window
				.footnotes
				.into_iter()
				.map(|footnote| WindowFootnoteReport {
					index: footnote.index as u64,
					label: footnote.label,
					before: footnote.before as u64,
				})
				.collect(),
		}
	}
}

impl From<engine::syntax::HeadingLocation> for ReadHeadingReport {
	fn from(location: engine::syntax::HeadingLocation) -> Self {
		Self {
			block: location.block as u64,
			text: location.text,
			index_in_block: location.index_in_block as u64,
			occurrence: location.occurrence as u64,
		}
	}
}

impl From<engine::syntax::SpanColumns> for SpanColumnsReport {
	fn from(spans: engine::syntax::SpanColumns) -> Self {
		Self {
			starts: spans.starts,
			lengths: spans.lengths,
		}
	}
}

impl From<engine::syntax::BlockColumns> for BlockColumnsReport {
	fn from(columns: engine::syntax::BlockColumns) -> Self {
		Self {
			version: columns.version,
			body_start: columns.body_start,
			blocks: BlockColumnReport {
				spans: columns.blocks.spans.into(),
				first_lines: columns.blocks.first_lines,
				line_counts: columns.blocks.line_counts,
				forced: columns.blocks.forced,
			},
			footnotes: columns.footnotes,
		}
	}
}
