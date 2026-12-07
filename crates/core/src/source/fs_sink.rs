use super::NoteSink;
use super::constants::{ERROR_WRITE_VERIFICATION, TEMP_PREFIX, TEMP_SUFFIX, WRITE_ATTEMPTS};
use super::fs::stamp_of;
use crate::convert::count_i64;
use crate::error::Result;
use crate::model::FileStamp;
use crate::repository::validate_name;
use std::fs;
use std::io;
use std::path::PathBuf;

pub struct FsSink {
	root: PathBuf,
}

impl FsSink {
	pub fn new(root: impl Into<PathBuf>) -> Self {
		Self { root: root.into() }
	}

	fn write_once(&self, filename: &str, bytes: &[u8]) -> io::Result<()> {
		let target = self.root.join(filename);
		let temporary = self
			.root
			.join(format!("{TEMP_PREFIX}{filename}{TEMP_SUFFIX}"));

		fs::write(&temporary, bytes)?;

		fs::rename(&temporary, &target).inspect_err(|_| {
			let _ = fs::remove_file(&temporary);
		})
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

	fn delete(&self, filename: &str) -> Result<()> {
		validate_name(filename)?;

		match fs::remove_file(self.root.join(filename)) {
			Err(error) if error.kind() != io::ErrorKind::NotFound => Err(error.into()),
			_ => Ok(()),
		}
	}
}
