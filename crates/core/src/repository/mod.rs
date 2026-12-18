mod constants;
mod fs_repository;
mod ops;

pub use fs_repository::FsRepository;
pub use ops::{DirEntry, MoveResult, RepositoryOps, validate_name, validate_relative_path};

use crate::clock::now_ms;
use crate::error::Result;
use uuid::Uuid;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NewRepository {
	pub id: String,
	pub created_at: i64,
}

pub fn new_repository() -> NewRepository {
	NewRepository {
		id: Uuid::new_v4().to_string(),
		created_at: now_ms(),
	}
}

pub fn keep_copy(repository: &dyn RepositoryFiles, path: &str, text: &str) -> Result<()> {
	if repository.read_text(path)?.as_deref() == Some(text) {
		return Ok(());
	}

	repository.write_text(path, text)
}

pub trait RepositoryFiles: Send + Sync {
	fn read_text(&self, path: &str) -> Result<Option<String>>;
	fn write_text(&self, path: &str, text: &str) -> Result<()>;
	fn delete_file(&self, path: &str) -> Result<()>;
	fn list_files(&self, directory: &str) -> Result<Vec<String>>;
}
