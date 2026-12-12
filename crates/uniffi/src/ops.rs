use crate::Engine;
use crate::records::{EngineError, MoveReport, MoveRequest};
use crate::repository::{ForeignRepository, RepositoryFiles, StateHandle, VersionsHandle};
use crate::source::{ForeignSink, NoteSink};
use engine::ops::MoveRequest as CoreMoveRequest;
use std::sync::Arc;

#[uniffi::export]
pub fn folder_tree(root_path: String, reserved: Vec<String>) -> Result<Vec<String>, EngineError> {
	Ok(engine::ops::folder_tree(
		&engine::repository::FsRepository::new(root_path),
		&reserved,
	)?)
}

#[uniffi::export]
impl Engine {
	pub fn rename_folder(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		versions: Arc<VersionsHandle>,
		state: Arc<StateHandle>,
		path: String,
		new_name: String,
	) -> Result<String, EngineError> {
		let ops = ForeignRepository::new(repository);
		let repository = engine::ops::Repository {
			ops: &ops,
			versions: versions.core(),
			state: state.core(),
		};

		Ok(self.inner.rename_folder(&repository, &path, &new_name)?)
	}

	pub fn remove_folder(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		versions: Arc<VersionsHandle>,
		state: Arc<StateHandle>,
		path: String,
		drop_versions: bool,
	) -> Result<(), EngineError> {
		let ops = ForeignRepository::new(repository);
		let repository = engine::ops::Repository {
			ops: &ops,
			versions: versions.core(),
			state: state.core(),
		};

		Ok(self
			.inner
			.remove_folder(&repository, &path, drop_versions)?)
	}

	pub fn trash_note(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		versions: Arc<VersionsHandle>,
		state: Arc<StateHandle>,
		folder_path: String,
		filename: String,
		trash_path: String,
	) -> Result<String, EngineError> {
		let ops = ForeignRepository::new(repository);
		let repository = engine::ops::Repository {
			ops: &ops,
			versions: versions.core(),
			state: state.core(),
		};

		Ok(self
			.inner
			.trash_note(&repository, &folder_path, &filename, &trash_path)?)
	}

	pub fn move_note(
		&self,
		repository: Arc<dyn RepositoryFiles>,
		versions: Arc<VersionsHandle>,
		state: Arc<StateHandle>,
		request: MoveRequest,
		to_sink: Arc<dyn NoteSink>,
	) -> Result<MoveReport, EngineError> {
		let ops = ForeignRepository::new(repository);
		let repository = engine::ops::Repository {
			ops: &ops,
			versions: versions.core(),
			state: state.core(),
		};
		let sink = ForeignSink::new(to_sink);

		Ok(self
			.inner
			.move_note(
				&repository,
				&CoreMoveRequest {
					filename: &request.filename,
					from_path: &request.from_path,
					to_path: &request.to_path,
				},
				&sink,
			)?
			.into())
	}
}
