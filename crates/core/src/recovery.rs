use crate::atomic;
use crate::error::Result;
use crate::repository::FsRepository;
use crate::source::constants::{HIDDEN_PREFIX, NOTE_EXTENSION, RECOVERY_FOLDER};
use crate::versions::{RepositoryVersions, VersionLimits};
use std::fs;
use std::path::Path;
use std::sync::Arc;

pub fn recover_pending_writes(root: &Path) -> Result<()> {
	let backups = root.join(RECOVERY_FOLDER);

	if !backups.is_dir() {
		return Ok(());
	}

	let versions = RepositoryVersions::new(Arc::new(FsRepository::new(root)));

	recover_folder(root, &versions, &backups, "")
}

fn recover_folder(
	root: &Path,
	versions: &RepositoryVersions,
	backups: &Path,
	folder_path: &str,
) -> Result<()> {
	for entry in fs::read_dir(backups.join(folder_path))? {
		let entry = entry?;
		let Ok(name) = entry.file_name().into_string() else {
			continue;
		};
		let path = Path::new(folder_path).join(&name);
		let Some(path) = path.to_str() else {
			continue;
		};

		if entry.file_type()?.is_dir() {
			recover_folder(root, versions, backups, path)?;
		} else if name.starts_with(HIDDEN_PREFIX) {
			fs::remove_file(entry.path())?;
		} else {
			recover_note(root, versions, &entry.path(), path, &name)?;
		}
	}

	Ok(())
}

fn recover_note(
	root: &Path,
	versions: &RepositoryVersions,
	backup: &Path,
	note_path: &str,
	filename: &str,
) -> Result<()> {
	let pending = fs::read(backup)?;
	let target = root.join(note_path);

	if target.is_file() {
		let current = fs::read(&target)?;

		if current != pending {
			versions.commit_text(
				note_path,
				filename.trim_end_matches(NOTE_EXTENSION),
				&String::from_utf8_lossy(&current),
				VersionLimits::default(),
			)?;
			atomic::overwrite(&target, &pending)?;
		}
	} else {
		if let Some(parent) = target.parent() {
			fs::create_dir_all(parent)?;
		}

		atomic::replace(&target, &pending)?;
	}

	fs::remove_file(backup)?;

	Ok(())
}
