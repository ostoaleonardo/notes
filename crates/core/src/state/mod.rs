mod constants;
pub mod documents;
pub mod paths;

use crate::error::{Error, Result};
use crate::repository::{RepositoryFiles, keep_copy};
use crate::versions::{NOTES_FOLDER, VERSIONS_SUFFIX};
use constants::{
	BACKSLASH, CORRUPT_SUFFIX, ERROR_INVALID_JSON, NO_DOCUMENT, PATH_SEPARATOR, STATE_EXTENSION,
};
use documents::{PATH_DOCUMENTS, Rewrite};
use serde_json::Value;
use std::io::{self, ErrorKind};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

pub struct RepositoryState {
	repository: Arc<dyn RepositoryFiles>,
	guard: Mutex<()>,
}

fn is_valid_name(name: &str) -> bool {
	let stem = name.strip_suffix(STATE_EXTENSION).unwrap_or_default();

	!stem.is_empty()
		&& !name.ends_with(VERSIONS_SUFFIX)
		&& !name.contains(PATH_SEPARATOR)
		&& !name.contains(BACKSLASH)
}

fn state_path(name: &str) -> Result<String> {
	if !is_valid_name(name) {
		return Err(Error::InvalidName(name.to_string()));
	}

	Ok(format!("{NOTES_FOLDER}{PATH_SEPARATOR}{name}"))
}

fn invalid_json() -> Error {
	Error::Io(io::Error::new(ErrorKind::InvalidData, ERROR_INVALID_JSON))
}

impl RepositoryState {
	pub fn new(repository: Arc<dyn RepositoryFiles>) -> Self {
		Self {
			repository,
			guard: Mutex::new(()),
		}
	}

	fn lock(&self) -> MutexGuard<'_, ()> {
		self.guard.lock().unwrap_or_else(PoisonError::into_inner)
	}

	fn read_document(&self, path: &str) -> Result<Option<String>> {
		let Some(text) = self.repository.read_text(path)? else {
			return Ok(None);
		};

		if serde_json::from_str::<Value>(&text).is_ok() {
			return Ok(Some(text));
		}

		keep_copy(
			self.repository.as_ref(),
			&format!("{path}{CORRUPT_SUFFIX}"),
			&text,
		)?;

		Ok(None)
	}

	pub fn read(&self, name: &str) -> Result<Option<String>> {
		let path = state_path(name)?;
		let _lock = self.lock();

		self.read_document(&path)
	}

	pub fn update(&self, name: &str, action: &str) -> Result<String> {
		let path = state_path(name)?;
		let _lock = self.lock();
		let current = self
			.read_document(&path)?
			.unwrap_or_else(|| NO_DOCUMENT.to_string());

		let Some(next) = documents::apply(name, &current, action)? else {
			return documents::normalize(name, &current);
		};

		self.repository.write_text(&path, &next)?;

		Ok(next)
	}

	pub fn write(&self, name: &str, json: &str) -> Result<()> {
		let path = state_path(name)?;

		serde_json::from_str::<Value>(json).map_err(|_| invalid_json())?;

		let _lock = self.lock();

		self.repository.write_text(&path, json)
	}

	pub fn delete(&self, name: &str) -> Result<()> {
		let path = state_path(name)?;
		let _lock = self.lock();

		self.repository.delete_file(&path)
	}

	pub fn rewrite_paths(&self, from: &str, to: &str) -> Result<()> {
		if from.is_empty() || to.is_empty() || from == to {
			return Ok(());
		}

		let _lock = self.lock();
		let mut failure = None;

		for (name, rewrite) in PATH_DOCUMENTS {
			if let Err(error) = self.rewrite_file(name, *rewrite, from, to) {
				failure.get_or_insert(error);
			}
		}

		failure.map_or(Ok(()), Err)
	}

	fn rewrite_file(&self, name: &str, rewrite: Rewrite, from: &str, to: &str) -> Result<()> {
		let path = state_path(name)?;

		let Some(text) = self.repository.read_text(&path)? else {
			return Ok(());
		};

		let Ok(mut document) = serde_json::from_str::<Value>(&text) else {
			return Ok(());
		};

		if rewrite(&mut document, from, to) {
			self.repository.write_text(&path, &document.to_string())?;
		}

		Ok(())
	}
}
