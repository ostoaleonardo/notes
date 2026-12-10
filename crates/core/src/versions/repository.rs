use super::constants::{
	CORRUPT_SUFFIX, DEFAULT_MAX_AGE_MS, DEFAULT_MAX_VERSIONS, ERROR_LOCK_POISONED, KEY_ENTRIES,
	NOTES_FOLDER, PATH_SEPARATOR, VERSIONS_SUFFIX,
};
use super::store::{NewVersion, commit_version};
use crate::clock::now_ms;
use crate::error::{Error, Result};
use crate::repository::RepositoryFiles;
use crate::source::percent::{decode, encode};
use serde_json::Value;
use std::io;
use std::sync::{Arc, Mutex};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct VersionLimits {
	pub max_versions: Option<usize>,
	pub max_age_ms: Option<i64>,
}

pub struct HistoryMove<'a> {
	pub versions: &'a RepositoryVersions,
	pub from_path: &'a str,
	pub to_path: &'a str,
}

pub struct RepositoryVersions {
	repository: Arc<dyn RepositoryFiles>,
	guard: Mutex<()>,
}

fn filename_of(note_path: &str) -> String {
	format!("{}{VERSIONS_SUFFIX}", encode(note_path))
}

fn notes_path(filename: &str) -> String {
	format!("{NOTES_FOLDER}{PATH_SEPARATOR}{filename}")
}

fn is_empty_store(value: &Value) -> bool {
	match value {
		Value::Array(items) => items.is_empty(),
		other => other[KEY_ENTRIES].as_array().is_none_or(Vec::is_empty),
	}
}

impl RepositoryVersions {
	pub fn new(repository: Arc<dyn RepositoryFiles>) -> Self {
		Self {
			repository,
			guard: Mutex::new(()),
		}
	}

	fn lock(&self) -> Result<std::sync::MutexGuard<'_, ()>> {
		self.guard
			.lock()
			.map_err(|_| Error::Io(io::Error::other(ERROR_LOCK_POISONED)))
	}

	fn read_valid(&self, directory: &str, filename: &str) -> Result<Option<String>> {
		let path = format!("{directory}{PATH_SEPARATOR}{filename}");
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

	pub fn read(&self, note_path: &str) -> Result<Option<String>> {
		let _lock = self.lock()?;

		self.read_valid(NOTES_FOLDER, &filename_of(note_path))
	}

	pub fn write(&self, note_path: &str, json: &str) -> Result<()> {
		let _lock = self.lock()?;

		self.repository
			.write_text(&notes_path(&filename_of(note_path)), json)
	}

	pub fn delete(&self, note_path: &str) -> Result<()> {
		let _lock = self.lock()?;

		self.repository
			.delete_file(&notes_path(&filename_of(note_path)))
	}

	pub fn commit(&self, note_path: &str, version: &NewVersion<'_>) -> Result<bool> {
		let _lock = self.lock()?;
		let filename = filename_of(note_path);
		let raw = self.read_valid(NOTES_FOLDER, &filename)?;

		let written = commit_version(raw.as_deref(), version)
			.map_err(|message| Error::Io(io::Error::other(message)))?;

		match written {
			Some(json) => {
				self.repository.write_text(&notes_path(&filename), &json)?;

				Ok(true)
			}
			None => Ok(false),
		}
	}

	pub fn commit_text(
		&self,
		note_path: &str,
		title: &str,
		content: &str,
		limits: VersionLimits,
	) -> Result<bool> {
		let id = Uuid::new_v4().to_string();

		self.commit(
			note_path,
			&NewVersion {
				id: &id,
				title,
				created_at: now_ms(),
				content,
				max_versions: limits.max_versions.unwrap_or(DEFAULT_MAX_VERSIONS),
				max_age_ms: limits.max_age_ms.unwrap_or(DEFAULT_MAX_AGE_MS),
			},
		)
	}

	pub fn rename(&self, old_path: &str, new_path: &str) -> Result<()> {
		let _lock = self.lock()?;

		self.move_store(old_path, new_path)
	}

	pub fn replace(&self, old_path: &str, new_path: &str) -> Result<()> {
		let _lock = self.lock()?;
		let moving = self.read_valid(NOTES_FOLDER, &filename_of(old_path))?;
		let has_history = moving
			.is_some_and(|raw| !is_empty_store(&serde_json::from_str(&raw).unwrap_or(Value::Null)));

		if has_history {
			return self.move_store(old_path, new_path);
		}

		self.repository
			.delete_file(&notes_path(&filename_of(new_path)))
	}

	fn move_store(&self, old_path: &str, new_path: &str) -> Result<()> {
		let Some(raw) = self.read_valid(NOTES_FOLDER, &filename_of(old_path))? else {
			return Ok(());
		};

		let parsed: Value = serde_json::from_str(&raw).unwrap_or(Value::Null);

		if is_empty_store(&parsed) {
			return Ok(());
		}

		self.repository
			.write_text(&notes_path(&filename_of(new_path)), &raw)?;
		self.repository
			.delete_file(&notes_path(&filename_of(old_path)))
	}

	fn paths_under(&self, prefix: &str) -> Result<Vec<String>> {
		let wanted = encode(&format!("{prefix}{PATH_SEPARATOR}"));

		Ok(self
			.repository
			.list_files(NOTES_FOLDER)?
			.into_iter()
			.filter(|name| name.starts_with(&wanted) && name.ends_with(VERSIONS_SUFFIX))
			.map(|name| decode(&name[..name.len() - VERSIONS_SUFFIX.len()]))
			.collect())
	}

	pub fn rename_under(&self, old_prefix: &str, new_prefix: &str) -> Result<()> {
		let _lock = self.lock()?;

		for note_path in self.paths_under(old_prefix)? {
			let renamed = format!("{new_prefix}{}", &note_path[old_prefix.len()..]);

			self.move_store(&note_path, &renamed)?;
		}

		Ok(())
	}

	pub fn delete_under(&self, prefix: &str) -> Result<()> {
		let _lock = self.lock()?;

		for note_path in self.paths_under(prefix)? {
			self.repository
				.delete_file(&notes_path(&filename_of(&note_path)))?;
		}

		Ok(())
	}

	pub fn migrate_legacy(&self, folder: &str, folder_path: &str) -> Result<()> {
		let _lock = self.lock()?;

		for name in self.repository.list_files(folder)? {
			let Some(filename) = name.strip_suffix(VERSIONS_SUFFIX) else {
				continue;
			};

			if let Some(raw) = self.read_valid(folder, &name)? {
				let note_path = if folder_path.is_empty() {
					filename.to_string()
				} else {
					format!("{folder_path}{PATH_SEPARATOR}{filename}")
				};

				self.repository
					.write_text(&notes_path(&filename_of(&note_path)), &raw)?;
			}

			self.repository
				.delete_file(&format!("{folder}{PATH_SEPARATOR}{name}"))?;
		}

		Ok(())
	}
}
