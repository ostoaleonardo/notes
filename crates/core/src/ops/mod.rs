mod constants;

use crate::engine::Engine;
use crate::error::{Error, Result};
use crate::model::{FileStamp, NoteInput};
use crate::names::{names_collide, unique_name};
use crate::repository::{MoveResult, RepositoryOps, validate_name};
use crate::source::NoteSink;
use crate::state::RepositoryState;
use crate::versions::RepositoryVersions;
use constants::{HIDDEN_PREFIX, NOTE_EXTENSION, PATH_SEPARATOR};
use serde::{Deserialize, Serialize};
use std::io::{self, ErrorKind};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum MoveOutcome {
	Moved(FileStamp),
	TargetExists,
	SourceMissing,
}

pub struct MoveRequest<'a> {
	pub filename: &'a str,
	pub from_path: &'a str,
	pub to_path: &'a str,
}

pub struct Repository<'a> {
	pub ops: &'a dyn RepositoryOps,
	pub versions: &'a RepositoryVersions,
	pub state: &'a RepositoryState,
}

fn join(directory: &str, name: &str) -> String {
	if directory.is_empty() {
		name.to_string()
	} else {
		format!("{directory}{PATH_SEPARATOR}{name}")
	}
}

fn parent_of(path: &str) -> &str {
	path.rsplit_once(PATH_SEPARATOR)
		.map_or("", |(parent, _)| parent)
}

pub fn folder_tree(repository: &dyn RepositoryOps, reserved: &[String]) -> Result<Vec<String>> {
	let mut folders = Vec::new();

	collect_folders(repository, "", reserved, &mut folders)?;

	Ok(folders)
}

fn collect_folders(
	repository: &dyn RepositoryOps,
	directory: &str,
	reserved: &[String],
	folders: &mut Vec<String>,
) -> Result<()> {
	let mut children: Vec<String> = repository
		.list_dir(directory)?
		.into_iter()
		.filter(|entry| {
			entry.is_dir
				&& !entry.name.starts_with(HIDDEN_PREFIX)
				&& !reserved.contains(&entry.name)
		})
		.map(|entry| entry.name)
		.collect();

	children.sort_unstable();

	for name in children {
		let path = join(directory, &name);

		folders.push(path.clone());
		collect_folders(repository, &path, reserved, folders)?;
	}

	Ok(())
}

fn colliding_sibling(
	repository: &dyn RepositoryOps,
	directory: &str,
	name: &str,
	ignoring: Option<&str>,
) -> Result<bool> {
	Ok(repository
		.list_dir(directory)?
		.iter()
		.any(|entry| ignoring != Some(entry.name.as_str()) && names_collide(&entry.name, name)))
}

fn entry_names(repository: &dyn RepositoryOps, directory: &str) -> Result<Vec<String>> {
	Ok(repository
		.list_dir(directory)?
		.into_iter()
		.map(|entry| entry.name)
		.collect())
}

fn free_trash_name(
	repository: &dyn RepositoryOps,
	trash_path: &str,
	filename: &str,
) -> Result<String> {
	let stem = filename.strip_suffix(NOTE_EXTENSION).unwrap_or(filename);
	let extension = if stem.len() == filename.len() {
		""
	} else {
		NOTE_EXTENSION
	};

	Ok(unique_name(
		&entry_names(repository, trash_path)?,
		stem,
		extension,
		None,
	))
}

impl Engine {
	pub fn rename_folder(
		&self,
		repository: &Repository<'_>,
		path: &str,
		new_name: &str,
	) -> Result<String> {
		validate_name(new_name)?;

		let parent = parent_of(path);
		let new_path = join(parent, new_name);
		let old_name = path
			.rsplit_once(PATH_SEPARATOR)
			.map_or(path, |(_, name)| name);

		if colliding_sibling(repository.ops, parent, new_name, Some(old_name))? {
			return Err(Error::AlreadyExists(new_name.to_string()));
		}

		repository.ops.rename_dir(path, new_name)?;

		self.rename_folder_index(path, new_name).inspect_err(|_| {
			let _ = repository.ops.rename_dir(&new_path, old_name);
		})?;

		if let Err(error) = repository.versions.rename_under(path, &new_path) {
			let _ = self.rename_folder_index(&new_path, old_name);
			let _ = repository.ops.rename_dir(&new_path, old_name);

			return Err(error);
		}

		let _ = repository.state.rewrite_paths(path, &new_path);

		Ok(new_path)
	}

	pub fn remove_folder(
		&self,
		repository: &Repository<'_>,
		path: &str,
		drop_versions: bool,
	) -> Result<()> {
		self.delete_folder(path)?;
		repository.ops.remove_dir(path)?;

		if drop_versions {
			repository.versions.delete_under(path)?;
		}

		Ok(())
	}

	pub fn trash_note(
		&self,
		repository: &Repository<'_>,
		folder_path: &str,
		filename: &str,
		trash_path: &str,
	) -> Result<String> {
		validate_name(filename)?;
		repository.ops.create_dir(trash_path)?;

		let source = join(folder_path, filename);
		let mut target_name = free_trash_name(repository.ops, trash_path, filename)?;

		loop {
			match repository
				.ops
				.move_file(&source, &join(trash_path, &target_name))?
			{
				MoveResult::Moved => break,
				MoveResult::SourceMissing => {
					return Err(Error::Io(io::Error::new(ErrorKind::NotFound, source)));
				}
				MoveResult::TargetExists => {
					target_name = free_trash_name(repository.ops, trash_path, filename)?;
				}
			}
		}

		let _ = repository
			.versions
			.rename(&source, &join(trash_path, &target_name));

		self.remove(folder_path, &[filename.to_string()])?;

		Ok(target_name)
	}

	pub fn move_note(
		&self,
		repository: &Repository<'_>,
		request: &MoveRequest<'_>,
		to_sink: &dyn NoteSink,
	) -> Result<MoveOutcome> {
		let MoveRequest {
			filename,
			from_path,
			to_path,
		} = request;

		validate_name(filename)?;

		let source = join(from_path, filename);
		let target = join(to_path, filename);

		if colliding_sibling(repository.ops, to_path, filename, None)? {
			return Ok(MoveOutcome::TargetExists);
		}

		match repository.ops.move_file(&source, &target)? {
			MoveResult::TargetExists => return Ok(MoveOutcome::TargetExists),
			MoveResult::SourceMissing => return Ok(MoveOutcome::SourceMissing),
			MoveResult::Moved => {}
		}

		let renamed = repository.versions.rename(&source, &target);

		if let Err(error) = renamed {
			let _ = repository.ops.move_file(&target, &source);

			return Err(error);
		}

		let _ = repository.state.rewrite_paths(&source, &target);

		let stamp = to_sink
			.stat(filename)?
			.ok_or_else(|| Error::Io(io::Error::new(ErrorKind::NotFound, target.clone())))?;

		let created = self.created_of(from_path, filename).ok().flatten();
		let _ = self.remove(from_path, &[filename.to_string()]);

		if let Some(text) = repository.ops.read_text(&target)? {
			let _ = self.write(
				to_path,
				vec![NoteInput {
					filename: filename.to_string(),
					modified: stamp.modified,
					size: stamp.size,
					text,
					created,
				}],
			);
		}

		Ok(MoveOutcome::Moved(stamp))
	}
}
