use crate::records::{EngineError, VersionRequest};
use engine::error::Result as CoreResult;
use engine::repository::{
	DirEntry, MoveResult, RepositoryFiles as CoreRepositoryFiles,
	RepositoryOps as CoreRepositoryOps,
};
use engine::state::RepositoryState;
use engine::versions::{RepositoryVersions, VersionLimits};
use std::sync::Arc;

#[derive(uniffi::Record)]
pub struct NewRepositoryRecord {
	pub id: String,
	pub created_at: i64,
}

#[uniffi::export]
pub fn new_repository() -> NewRepositoryRecord {
	let created = engine::repository::new_repository();

	NewRepositoryRecord {
		id: created.id,
		created_at: created.created_at,
	}
}

#[uniffi::export(with_foreign)]
pub trait RepositoryFiles: Send + Sync {
	fn read_text(&self, path: String) -> Result<Option<String>, EngineError>;
	fn write_text(&self, path: String, text: String) -> Result<(), EngineError>;
	fn delete_file(&self, path: String) -> Result<(), EngineError>;
	fn list_files(&self, directory: String) -> Result<Vec<String>, EngineError>;
	fn list_dir(&self, path: String) -> Result<Vec<DirEntry>, EngineError>;
	fn exists(&self, path: String) -> Result<bool, EngineError>;
	fn create_dir(&self, path: String) -> Result<(), EngineError>;
	fn rename_dir(&self, path: String, new_name: String) -> Result<(), EngineError>;
	fn move_file(&self, from: String, to: String) -> Result<MoveResult, EngineError>;
	fn remove_dir(&self, path: String) -> Result<(), EngineError>;
}

pub(crate) struct ForeignRepository {
	inner: Arc<dyn RepositoryFiles>,
}

impl CoreRepositoryFiles for ForeignRepository {
	fn read_text(&self, path: &str) -> CoreResult<Option<String>> {
		Ok(self.inner.read_text(path.to_string())?)
	}

	fn write_text(&self, path: &str, text: &str) -> CoreResult<()> {
		Ok(self.inner.write_text(path.to_string(), text.to_string())?)
	}

	fn delete_file(&self, path: &str) -> CoreResult<()> {
		Ok(self.inner.delete_file(path.to_string())?)
	}

	fn list_files(&self, directory: &str) -> CoreResult<Vec<String>> {
		Ok(self.inner.list_files(directory.to_string())?)
	}
}

impl ForeignRepository {
	pub(crate) fn new(inner: Arc<dyn RepositoryFiles>) -> Self {
		Self { inner }
	}
}

impl CoreRepositoryOps for ForeignRepository {
	fn list_dir(&self, path: &str) -> CoreResult<Vec<DirEntry>> {
		Ok(self.inner.list_dir(path.to_string())?)
	}

	fn exists(&self, path: &str) -> CoreResult<bool> {
		Ok(self.inner.exists(path.to_string())?)
	}

	fn create_dir(&self, path: &str) -> CoreResult<()> {
		Ok(self.inner.create_dir(path.to_string())?)
	}

	fn rename_dir(&self, path: &str, new_name: &str) -> CoreResult<()> {
		Ok(self
			.inner
			.rename_dir(path.to_string(), new_name.to_string())?)
	}

	fn move_file(&self, from: &str, to: &str) -> CoreResult<MoveResult> {
		Ok(self.inner.move_file(from.to_string(), to.to_string())?)
	}

	fn remove_dir(&self, path: &str) -> CoreResult<()> {
		Ok(self.inner.remove_dir(path.to_string())?)
	}
}

#[derive(uniffi::Object)]
pub struct FsRepositoryHandle {
	inner: engine::repository::FsRepository,
}

#[uniffi::export]
impl FsRepositoryHandle {
	#[uniffi::constructor]
	pub fn new(path: String) -> Arc<Self> {
		Arc::new(Self {
			inner: engine::repository::FsRepository::new(path),
		})
	}
}

#[uniffi::export]
impl RepositoryFiles for FsRepositoryHandle {
	fn read_text(&self, path: String) -> Result<Option<String>, EngineError> {
		Ok(CoreRepositoryFiles::read_text(&self.inner, &path)?)
	}

	fn write_text(&self, path: String, text: String) -> Result<(), EngineError> {
		Ok(CoreRepositoryFiles::write_text(&self.inner, &path, &text)?)
	}

	fn delete_file(&self, path: String) -> Result<(), EngineError> {
		Ok(CoreRepositoryFiles::delete_file(&self.inner, &path)?)
	}

	fn list_files(&self, directory: String) -> Result<Vec<String>, EngineError> {
		Ok(CoreRepositoryFiles::list_files(&self.inner, &directory)?)
	}

	fn list_dir(&self, path: String) -> Result<Vec<DirEntry>, EngineError> {
		Ok(CoreRepositoryOps::list_dir(&self.inner, &path)?)
	}

	fn exists(&self, path: String) -> Result<bool, EngineError> {
		Ok(CoreRepositoryOps::exists(&self.inner, &path)?)
	}

	fn create_dir(&self, path: String) -> Result<(), EngineError> {
		Ok(CoreRepositoryOps::create_dir(&self.inner, &path)?)
	}

	fn rename_dir(&self, path: String, new_name: String) -> Result<(), EngineError> {
		Ok(CoreRepositoryOps::rename_dir(
			&self.inner,
			&path,
			&new_name,
		)?)
	}

	fn move_file(&self, from: String, to: String) -> Result<MoveResult, EngineError> {
		Ok(CoreRepositoryOps::move_file(&self.inner, &from, &to)?)
	}

	fn remove_dir(&self, path: String) -> Result<(), EngineError> {
		Ok(CoreRepositoryOps::remove_dir(&self.inner, &path)?)
	}
}

#[derive(uniffi::Object)]
pub struct VersionsHandle {
	inner: RepositoryVersions,
}

impl VersionsHandle {
	pub(crate) fn core(&self) -> &RepositoryVersions {
		&self.inner
	}
}

#[uniffi::export]
impl VersionsHandle {
	#[uniffi::constructor]
	pub fn new(repository: Arc<dyn RepositoryFiles>) -> Arc<Self> {
		Arc::new(Self {
			inner: RepositoryVersions::new(Arc::new(ForeignRepository::new(repository))),
		})
	}

	pub fn read(&self, note_path: String) -> Result<Option<String>, EngineError> {
		Ok(self.inner.read(&note_path)?)
	}

	pub fn write(&self, note_path: String, json: String) -> Result<(), EngineError> {
		Ok(self.inner.write(&note_path, &json)?)
	}

	pub fn delete(&self, note_path: String) -> Result<(), EngineError> {
		Ok(self.inner.delete(&note_path)?)
	}

	pub fn commit(&self, note_path: String, version: VersionRequest) -> Result<bool, EngineError> {
		Ok(self.inner.commit_text(
			&note_path,
			&version.title,
			&version.content,
			VersionLimits {
				max_versions: version.max_versions.map(|count| count as usize),
				max_age_ms: version.max_age_ms,
			},
		)?)
	}

	pub fn rename(&self, old_path: String, new_path: String) -> Result<(), EngineError> {
		Ok(self.inner.rename(&old_path, &new_path)?)
	}

	pub fn rename_under(&self, old_prefix: String, new_prefix: String) -> Result<(), EngineError> {
		Ok(self.inner.rename_under(&old_prefix, &new_prefix)?)
	}

	pub fn delete_under(&self, prefix: String) -> Result<(), EngineError> {
		Ok(self.inner.delete_under(&prefix)?)
	}

	pub fn migrate_legacy(&self, folder: String, folder_path: String) -> Result<(), EngineError> {
		Ok(self.inner.migrate_legacy(&folder, &folder_path)?)
	}
}

#[derive(uniffi::Object)]
pub struct StateHandle {
	inner: RepositoryState,
}

impl StateHandle {
	pub(crate) fn core(&self) -> &RepositoryState {
		&self.inner
	}
}

#[uniffi::export]
impl StateHandle {
	#[uniffi::constructor]
	pub fn new(repository: Arc<dyn RepositoryFiles>) -> Arc<Self> {
		Arc::new(Self {
			inner: RepositoryState::new(Arc::new(ForeignRepository::new(repository))),
		})
	}

	pub fn read(&self, name: String) -> Result<Option<String>, EngineError> {
		Ok(self.inner.read(&name)?)
	}

	pub fn write(&self, name: String, json: String) -> Result<(), EngineError> {
		Ok(self.inner.write(&name, &json)?)
	}

	pub fn delete(&self, name: String) -> Result<(), EngineError> {
		Ok(self.inner.delete(&name)?)
	}

	pub fn update(&self, name: String, action: String) -> Result<String, EngineError> {
		Ok(self.inner.update(&name, &action)?)
	}
}
