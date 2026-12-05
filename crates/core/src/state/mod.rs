mod constants;

use crate::error::{Error, Result};
use crate::repository::RepositoryFiles;
use crate::versions::{NOTES_FOLDER, VERSIONS_SUFFIX};
use constants::{
	BACKSLASH, CORRUPT_SUFFIX, ERROR_INVALID_JSON, ERROR_LOCK_POISONED, PATH_SEPARATOR,
	STATE_EXTENSION,
};
use serde_json::Value;
use std::io::{self, ErrorKind};
use std::sync::{Arc, Mutex, MutexGuard};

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

impl RepositoryState {
	pub fn new(repository: Arc<dyn RepositoryFiles>) -> Self {
		Self {
			repository,
			guard: Mutex::new(()),
		}
	}

	fn lock(&self) -> Result<MutexGuard<'_, ()>> {
		self.guard
			.lock()
			.map_err(|_| Error::Io(io::Error::other(ERROR_LOCK_POISONED)))
	}

	pub fn read(&self, name: &str) -> Result<Option<String>> {
		let path = state_path(name)?;
		let _lock = self.lock()?;

		let Some(text) = self.repository.read_text(&path)? else {
			return Ok(None);
		};

		if serde_json::from_str::<Value>(&text).is_ok() {
			return Ok(Some(text));
		}

		self.repository
			.write_text(&format!("{path}{CORRUPT_SUFFIX}"), &text)?;

		Ok(None)
	}

	pub fn write(&self, name: &str, json: &str) -> Result<()> {
		let path = state_path(name)?;

		serde_json::from_str::<Value>(json)
			.map_err(|_| Error::Io(io::Error::new(ErrorKind::InvalidData, ERROR_INVALID_JSON)))?;

		let _lock = self.lock()?;

		self.repository.write_text(&path, json)
	}

	pub fn delete(&self, name: &str) -> Result<()> {
		let path = state_path(name)?;
		let _lock = self.lock()?;

		self.repository.delete_file(&path)
	}
}
