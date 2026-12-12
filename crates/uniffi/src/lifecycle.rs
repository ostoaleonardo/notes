use crate::Engine;
use crate::records::{EngineError, NotePartsRecord, SaveReport};
use crate::repository::{ForeignRepository, RepositoryFiles, StateHandle, VersionsHandle};
use crate::source::{ForeignSink, NoteSink};
use engine::lifecycle::{PlanOutcome, PlanRequest, UpdatePlan, UpdateRequest};
use engine::versions::VersionLimits;
use std::sync::Arc;

#[derive(uniffi::Record)]
pub struct UpdatePlanRecord {
	pub filename: String,
	pub path: String,
	pub renamed: bool,
	pub modified: Option<i64>,
}

#[derive(uniffi::Enum)]
pub enum PlanReport {
	Planned { plan: UpdatePlanRecord },
	DuplicateTitle,
}

#[derive(uniffi::Record)]
pub struct VersionLimitsRecord {
	pub max_versions: Option<u32>,
	pub max_age_ms: Option<i64>,
}

#[derive(uniffi::Record)]
pub struct UpdateNoteRequest {
	pub folder_path: String,
	pub previous_filename: String,
	pub previous_title: String,
	pub known_modified: Option<i64>,
	pub plan: UpdatePlanRecord,
	pub draft: NotePartsRecord,
	pub original: NotePartsRecord,
	pub has_base: bool,
	pub limits: VersionLimitsRecord,
}

#[derive(uniffi::Record)]
pub struct UpdateReport {
	pub saved: SaveReport,
	pub merged: Option<NotePartsRecord>,
	pub kept_version_failed: bool,
}

#[derive(uniffi::Record)]
pub struct CreateReport {
	pub filename: String,
	pub path: String,
	pub saved: SaveReport,
}

#[uniffi::export]
impl Engine {
	pub fn plan_note_update(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		sink: Arc<dyn NoteSink>,
		folder_path: String,
		previous_filename: String,
		previous_title: String,
		title: String,
	) -> Result<PlanReport, EngineError> {
		let ops = ForeignRepository::new(repository);
		let sink = ForeignSink::new(sink);

		let outcome = self.inner.plan_note_update(
			&ops,
			&sink,
			&PlanRequest {
				folder_path: &folder_path,
				previous_filename: &previous_filename,
				previous_title: &previous_title,
				title: &title,
			},
		)?;

		Ok(match outcome {
			PlanOutcome::Planned(plan) => PlanReport::Planned { plan: plan.into() },
			PlanOutcome::DuplicateTitle => PlanReport::DuplicateTitle,
		})
	}

	pub fn create_note(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		sink: Arc<dyn NoteSink>,
		folder_path: String,
		title: String,
		note: NotePartsRecord,
	) -> Result<CreateReport, EngineError> {
		let ops = ForeignRepository::new(repository);
		let sink = ForeignSink::new(sink);
		let created = self
			.inner
			.create_note(&ops, &sink, &folder_path, &title, &note.into())?;

		Ok(CreateReport {
			filename: created.filename,
			path: created.path,
			saved: created.saved.into(),
		})
	}

	pub fn update_note(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		versions: Arc<VersionsHandle>,
		state: Arc<StateHandle>,
		sink: Arc<dyn NoteSink>,
		request: UpdateNoteRequest,
	) -> Result<UpdateReport, EngineError> {
		let ops = ForeignRepository::new(repository);
		let sink = ForeignSink::new(sink);
		let repository = engine::ops::Repository {
			ops: &ops,
			versions: versions.core(),
			state: state.core(),
		};
		let plan = UpdatePlan::from(request.plan);
		let draft = request.draft.into();
		let original = request.original.into();

		let outcome = self.inner.update_note(
			&repository,
			&sink,
			&UpdateRequest {
				folder_path: &request.folder_path,
				previous_filename: &request.previous_filename,
				previous_title: &request.previous_title,
				known_modified: request.known_modified,
				plan: &plan,
				draft: &draft,
				original: &original,
				has_base: request.has_base,
				limits: VersionLimits {
					max_versions: request.limits.max_versions.map(|count| count as usize),
					max_age_ms: request.limits.max_age_ms,
				},
			},
		)?;

		Ok(UpdateReport {
			saved: outcome.saved.into(),
			merged: outcome.merged.map(Into::into),
			kept_version_failed: outcome.kept_version_failed,
		})
	}
}

impl From<UpdatePlan> for UpdatePlanRecord {
	fn from(plan: UpdatePlan) -> Self {
		Self {
			filename: plan.filename,
			path: plan.path,
			renamed: plan.renamed,
			modified: plan.modified,
		}
	}
}

impl From<UpdatePlanRecord> for UpdatePlan {
	fn from(record: UpdatePlanRecord) -> Self {
		Self {
			filename: record.filename,
			path: record.path,
			renamed: record.renamed,
			modified: record.modified,
		}
	}
}
