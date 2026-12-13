use super::NoteSink;
use super::constants::{ERROR_WRITE_VERIFICATION, RECOVERY_FOLDER, WRITE_ATTEMPTS};
use super::fs::stamp_of;
use crate::atomic;
use crate::convert::count_i64;
use crate::error::Result;
use crate::model::FileStamp;
use crate::repository::validate_name;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

pub struct FsSink {
	root: PathBuf,
	backups: PathBuf,
}

impl FsSink {
	pub fn new(repository_root: impl Into<PathBuf>, folder_path: &str) -> Self {
		let repository_root = repository_root.into();

		Self {
			backups: repository_root.join(RECOVERY_FOLDER).join(folder_path),
			root: repository_root.join(folder_path),
		}
	}

	fn write_once(&self, filename: &str, bytes: &[u8]) -> io::Result<()> {
		let target = self.root.join(filename);

		if !target.is_file() {
			return atomic::replace(&target, bytes);
		}

		let backup = self.backups.join(filename);

		fs::create_dir_all(&self.backups)?;
		atomic::replace(&backup, bytes)?;
		atomic::overwrite(&target, bytes)?;
		fs::remove_file(backup)
	}
}

fn remove_if_present(path: &Path) -> io::Result<()> {
	match fs::remove_file(path) {
		Err(error) if error.kind() != io::ErrorKind::NotFound => Err(error),
		_ => Ok(()),
	}
}

impl NoteSink for FsSink {
	fn stat(&self, filename: &str) -> Result<Option<FileStamp>> {
		validate_name(filename)?;

		Ok(stamp_of(&self.root, filename))
	}

	fn write(&self, filename: &str, text: &str) -> Result<FileStamp> {
		validate_name(filename)?;

		for _ in 0..WRITE_ATTEMPTS {
			self.write_once(filename, text.as_bytes())?;

			if let Some(stamp) = stamp_of(&self.root, filename)
				&& stamp.size == count_i64(text.len())
			{
				return Ok(stamp);
			}
		}

		Err(io::Error::other(format!("{ERROR_WRITE_VERIFICATION} {filename}")).into())
	}

	fn rename(&self, from: &str, to: &str) -> Result<()> {
		validate_name(from)?;
		validate_name(to)?;

		fs::rename(self.root.join(from), self.root.join(to))?;
		remove_if_present(&self.backups.join(from))?;

		Ok(())
	}

	fn delete(&self, filename: &str) -> Result<()> {
		validate_name(filename)?;

		remove_if_present(&self.root.join(filename))?;
		remove_if_present(&self.backups.join(filename))?;

		Ok(())
	}
}
