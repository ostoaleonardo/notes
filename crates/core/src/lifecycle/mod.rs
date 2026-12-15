mod constants;

use crate::engine::Engine;
use crate::error::Result;
use crate::merge::{NoteParts, merge_note};
use crate::model::SaveOutcome;
use crate::names::{name_key, sanitize_filename, title_taken, unique_name};
use crate::ops::Repository;
use crate::repository::RepositoryOps;
use crate::source::NoteSink;
use crate::syntax::{NoteFields, compose, decompose};
use crate::versions::{HistoryMove, VersionLimits};
use constants::{NOTE_EXTENSION, PATH_SEPARATOR};
use serde_json::{Map, Value};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UpdatePlan {
	pub filename: String,
	pub path: String,
	pub renamed: bool,
	pub modified: Option<i64>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum PlanOutcome {
	Planned(UpdatePlan),
	DuplicateTitle,
}

pub struct PlanRequest<'a> {
	pub folder_path: &'a str,
	pub previous_filename: &'a str,
	pub previous_title: &'a str,
	pub title: &'a str,
}

pub struct UpdateRequest<'a> {
	pub folder_path: &'a str,
	pub previous_filename: &'a str,
	pub previous_title: &'a str,
	pub known_modified: Option<i64>,
	pub plan: &'a UpdatePlan,
	pub draft: &'a NoteParts,
	pub original: &'a NoteParts,
	pub has_base: bool,
	pub limits: VersionLimits,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct UpdateOutcome {
	pub saved: SaveOutcome,
	pub merged: Option<NoteParts>,
	pub kept_version_failed: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CreateOutcome {
	pub filename: String,
	pub path: String,
	pub saved: SaveOutcome,
}

fn join(directory: &str, name: &str) -> String {
	if directory.is_empty() {
		name.to_string()
	} else {
		format!("{directory}{PATH_SEPARATOR}{name}")
	}
}

fn markdown_names(repository: &dyn RepositoryOps, folder_path: &str) -> Result<Vec<String>> {
	Ok(repository
		.list_dir(folder_path)?
		.into_iter()
		.filter(|entry| !entry.is_dir && entry.name.to_lowercase().ends_with(NOTE_EXTENSION))
		.map(|entry| entry.name)
		.collect())
}

fn unique_filename(existing: &[String], title: &str, current: Option<&str>) -> String {
	unique_name(
		existing,
		&sanitize_filename(title, NOTE_EXTENSION),
		NOTE_EXTENSION,
		current,
	)
}

fn fields_of(parts: &NoteParts) -> Result<NoteFields> {
	let properties = match serde_json::from_str(&parts.properties_json) {
		Ok(Value::Object(map)) => map,
		_ => Map::new(),
	};

	Ok(NoteFields {
		tags: parts.tags.clone(),
		properties,
		invalid_frontmatter: parts.invalid_frontmatter.clone(),
		raw_frontmatter: parts.raw_frontmatter.clone(),
	})
}

fn compose_parts(parts: &NoteParts) -> Result<String> {
	Ok(compose(&fields_of(parts)?, &parts.body))
}

fn parts_of_file(text: &str) -> NoteParts {
	let decomposed = decompose(text);

	NoteParts {
		body: decomposed.body,
		tags: decomposed.tags.unwrap_or_default(),
		properties_json: Value::Object(decomposed.properties.unwrap_or_default()).to_string(),
		raw_frontmatter: decomposed.raw_frontmatter,
		invalid_frontmatter: decomposed.invalid_frontmatter,
	}
}

fn same_properties(left: &str, right: &str) -> bool {
	match (
		serde_json::from_str::<Value>(left),
		serde_json::from_str::<Value>(right),
	) {
		(Ok(a), Ok(b)) => a == b,
		_ => left == right,
	}
}

fn same_note(left: &NoteParts, right: &NoteParts) -> bool {
	left.body.trim() == right.body.trim()
		&& left.tags == right.tags
		&& same_properties(&left.properties_json, &right.properties_json)
		&& left.invalid_frontmatter == right.invalid_frontmatter
}

struct ExternalSync {
	draft: NoteParts,
	lost_text: bool,
}

fn plan_external_sync(
	draft: &NoteParts,
	original: &NoteParts,
	incoming: &NoteParts,
) -> Option<ExternalSync> {
	if same_note(incoming, original) {
		return None;
	}

	if same_note(draft, original) {
		return Some(ExternalSync {
			draft: incoming.clone(),
			lost_text: false,
		});
	}

	let merged = merge_note(original, draft, incoming);

	Some(ExternalSync {
		draft: merged.parts,
		lost_text: merged.lost_text,
	})
}

fn only_changes_case(filename: &str, title: &str) -> bool {
	let stem = sanitize_filename(title, NOTE_EXTENSION);
	let renamed = format!("{stem}{NOTE_EXTENSION}");

	renamed != filename && name_key(&renamed) == name_key(filename)
}

impl Engine {
	pub fn plan_note_update(
		&self,
		repository: &dyn RepositoryOps,
		sink: &dyn NoteSink,
		request: &PlanRequest<'_>,
	) -> Result<PlanOutcome> {
		let modified = sink
			.stat(request.previous_filename)?
			.map(|stamp| stamp.modified);
		let retitled = request.title != request.previous_title;

		if !retitled && modified.is_some() {
			return Ok(PlanOutcome::Planned(UpdatePlan {
				path: join(request.folder_path, request.previous_filename),
				filename: request.previous_filename.to_string(),
				renamed: false,
				modified,
			}));
		}

		let names = markdown_names(repository, request.folder_path)?;

		let rejected = retitled
			&& (title_taken(&names, request.title, Some(request.previous_filename))
				|| only_changes_case(request.previous_filename, request.title));

		if rejected {
			return Ok(PlanOutcome::DuplicateTitle);
		}

		let filename = unique_filename(&names, request.title, Some(request.previous_filename));

		Ok(PlanOutcome::Planned(UpdatePlan {
			path: join(request.folder_path, &filename),
			renamed: filename != request.previous_filename,
			filename,
			modified,
		}))
	}

	pub fn create_note(
		&self,
		repository: &dyn RepositoryOps,
		sink: &dyn NoteSink,
		folder_path: &str,
		title: &str,
		note: &NoteParts,
	) -> Result<CreateOutcome> {
		let names = markdown_names(repository, folder_path)?;
		let filename = unique_filename(&names, title, None);
		let content = compose_parts(note)?;
		let saved = self.save_note(folder_path, sink, &filename, &content, None)?;

		Ok(CreateOutcome {
			path: join(folder_path, &filename),
			filename,
			saved,
		})
	}

	pub fn update_note(
		&self,
		repository: &Repository<'_>,
		sink: &dyn NoteSink,
		request: &UpdateRequest<'_>,
	) -> Result<UpdateOutcome> {
		let mut kept_version_failed = false;
		let merged = self.merge_external_edits(repository, request, &mut kept_version_failed)?;

		let mut parts = merged.clone().unwrap_or_else(|| request.draft.clone());

		if merged.is_none() {
			parts.raw_frontmatter = request
				.draft
				.raw_frontmatter
				.clone()
				.or_else(|| request.original.raw_frontmatter.clone());
		}

		let content = compose_parts(&parts)?;
		let plan = request.plan;

		let saved = if plan.renamed {
			let from_path = join(request.folder_path, request.previous_filename);
			let to_path = join(request.folder_path, &plan.filename);
			let history = HistoryMove {
				versions: repository.versions,
				from_path: &from_path,
				to_path: &to_path,
			};

			let saved = self.rename_note(
				request.folder_path,
				sink,
				request.previous_filename,
				&plan.filename,
				&content,
				Some(&history),
			)?;

			if matches!(saved, SaveOutcome::Saved(_)) {
				let _ = repository.state.rewrite_paths(&from_path, &to_path);
			}

			saved
		} else {
			self.save_note(
				request.folder_path,
				sink,
				&plan.filename,
				&content,
				plan.modified,
			)?
		};

		Ok(UpdateOutcome {
			saved,
			merged,
			kept_version_failed,
		})
	}

	fn merge_external_edits(
		&self,
		repository: &Repository<'_>,
		request: &UpdateRequest<'_>,
		kept_version_failed: &mut bool,
	) -> Result<Option<NoteParts>> {
		let Some(modified) = request.plan.modified else {
			return Ok(None);
		};

		if Some(modified) == request.known_modified {
			return Ok(None);
		}

		let path = join(request.folder_path, request.previous_filename);
		let text = repository.ops.read_text(&path)?.unwrap_or_default();
		let incoming = parts_of_file(&text);

		if !request.has_base {
			*kept_version_failed |= !keep_external_text(repository, request, &path, &incoming.body);

			return Ok(None);
		}

		let Some(sync) = plan_external_sync(request.draft, request.original, &incoming) else {
			return Ok(None);
		};

		if sync.lost_text {
			*kept_version_failed |= !keep_external_text(repository, request, &path, &incoming.body);
		}

		Ok(Some(sync.draft))
	}
}

fn keep_external_text(
	repository: &Repository<'_>,
	request: &UpdateRequest<'_>,
	path: &str,
	text: &str,
) -> bool {
	repository
		.versions
		.commit_text(path, request.previous_title, text, request.limits)
		.is_ok()
}
