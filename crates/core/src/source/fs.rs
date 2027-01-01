use super::constants::{HIDDEN_PREFIX, NOTE_EXTENSION};
use super::{CreationSource, NoteReader, NoteSource};
use crate::attachments::{file_kind, is_attachment_entry};
use crate::convert::{millis_i64, size_i64};
use crate::error::Result;
use crate::model::{FileStamp, NoteFile, SourceFile};
use rayon::prelude::*;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::UNIX_EPOCH;

pub struct FsSource {
	root: PathBuf,
	creation: Option<Arc<dyn CreationSource>>,
}

impl FsSource {
	pub fn new(root: impl Into<PathBuf>) -> Self {
		Self {
			root: root.into(),
			creation: None,
		}
	}

	pub fn with_creation(mut self, creation: Arc<dyn CreationSource>) -> Self {
		self.creation = Some(creation);

		self
	}

	fn describe(&self, name: String) -> Option<SourceFile> {
		if name.starts_with(HIDDEN_PREFIX) || !is_note(&name) {
			return None;
		}

		let stamp = stamp_of(&self.root, &name)?;

		Some(SourceFile {
			filename: name,
			modified: stamp.modified,
			size: stamp.size,
		})
	}
}

impl NoteSource for FsSource {
	fn scan(&self) -> Result<Vec<SourceFile>> {
		let mut names: Vec<String> = fs::read_dir(&self.root)?
			.filter_map(|entry| entry.ok()?.file_name().into_string().ok())
			.collect();

		names.sort();

		Ok(names
			.into_par_iter()
			.filter_map(|name| self.describe(name))
			.collect())
	}

	fn attachments(&self) -> Result<Vec<String>> {
		let mut names: Vec<String> = fs::read_dir(&self.root)?
			.filter_map(|entry| entry.ok())
			.filter(|entry| entry.file_type().is_ok_and(|kind| !kind.is_dir()))
			.filter_map(|entry| entry.file_name().into_string().ok())
			.filter(|name| file_kind(name).is_some() && is_attachment_entry(name, false))
			.collect();

		names.sort();

		Ok(names)
	}

	fn created(&self, files: &[&SourceFile]) -> Result<Vec<Option<i64>>> {
		let Some(creation) = &self.creation else {
			return Ok(vec![None; files.len()]);
		};
		let filenames: Vec<String> = files.iter().map(|file| file.filename.clone()).collect();

		creation.created(&filenames)
	}
}

impl NoteReader for FsSource {
	fn read(&self, files: &[&NoteFile]) -> Result<Vec<Option<String>>> {
		Ok(files
			.par_iter()
			.map(|file| {
				fs::read(self.root.join(&file.filename))
					.ok()
					.map(|bytes| String::from_utf8_lossy(&bytes).into_owned())
			})
			.collect())
	}
}

pub fn stamp_of(root: &Path, filename: &str) -> Option<FileStamp> {
	let metadata = fs::metadata(root.join(filename)).ok()?;

	if metadata.is_dir() {
		return None;
	}

	let modified = metadata
		.modified()
		.ok()
		.and_then(|time| time.duration_since(UNIX_EPOCH).ok())
		.map_or(0, millis_i64);

	Some(FileStamp {
		modified,
		size: size_i64(metadata.len()),
	})
}

fn is_note(name: &str) -> bool {
	name.len() >= NOTE_EXTENSION.len()
		&& name.is_char_boundary(name.len() - NOTE_EXTENSION.len())
		&& name[name.len() - NOTE_EXTENSION.len()..].eq_ignore_ascii_case(NOTE_EXTENSION)
}

pub struct RootReader {
	root: PathBuf,
}

impl RootReader {
	pub fn new(root: impl Into<PathBuf>) -> Self {
		Self { root: root.into() }
	}
}

impl NoteReader for RootReader {
	fn read(&self, files: &[&NoteFile]) -> Result<Vec<Option<String>>> {
		Ok(files
			.par_iter()
			.map(|file| {
				fs::read(self.root.join(file.path()))
					.ok()
					.map(|bytes| String::from_utf8_lossy(&bytes).into_owned())
			})
			.collect())
	}
}
