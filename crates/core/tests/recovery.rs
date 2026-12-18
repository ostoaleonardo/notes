use engine::recovery::recover_pending_writes;
use engine::repository::FsRepository;
use engine::source::{FsSink, NoteSink};
use engine::versions::RepositoryVersions;
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::PathBuf;
use std::sync::Arc;
use tempfile::TempDir;

const FOLDER: &str = "notes";

struct Repository {
	directory: TempDir,
}

impl Repository {
	fn new() -> Self {
		let directory = TempDir::new().unwrap();
		fs::create_dir(directory.path().join(FOLDER)).unwrap();

		Self { directory }
	}

	fn sink(&self) -> FsSink {
		FsSink::new(self.directory.path(), FOLDER)
	}

	fn note(&self) -> PathBuf {
		self.directory.path().join(FOLDER).join("a.md")
	}

	fn backup(&self) -> PathBuf {
		self.directory.path().join(".notes/recovery/notes/a.md")
	}

	fn leave_backup(&self, text: &str) {
		fs::create_dir_all(self.backup().parent().unwrap()).unwrap();
		fs::write(self.backup(), text).unwrap();
	}

	fn recover(&self) {
		recover_pending_writes(self.directory.path()).unwrap();
	}

	fn history(&self) -> String {
		let files = Arc::new(FsRepository::new(self.directory.path()));

		RepositoryVersions::new(files)
			.read("notes/a.md")
			.unwrap()
			.unwrap_or_default()
	}
}

#[test]
fn saving_over_a_note_keeps_the_same_file_and_leaves_no_backup() {
	let repository = Repository::new();
	repository
		.sink()
		.write("a.md", "a longer first text")
		.unwrap();
	let file = fs::metadata(repository.note()).unwrap().ino();

	repository.sink().write("a.md", "short").unwrap();

	assert_eq!(fs::read_to_string(repository.note()).unwrap(), "short");
	assert_eq!(fs::metadata(repository.note()).unwrap().ino(), file);
	assert!(!repository.backup().exists());
}

#[test]
fn renaming_a_note_keeps_the_same_file() {
	let repository = Repository::new();
	repository.sink().write("b.md", "text").unwrap();
	let source = repository.directory.path().join(FOLDER).join("b.md");
	let file = fs::metadata(source).unwrap().ino();

	repository.sink().rename("b.md", "a.md").unwrap();

	assert_eq!(fs::metadata(repository.note()).unwrap().ino(), file);
}

#[test]
fn finishes_an_interrupted_save_and_keeps_the_cut_text_as_a_version() {
	let repository = Repository::new();
	fs::write(repository.note(), "cut").unwrap();
	repository.leave_backup("the whole text");

	repository.recover();

	assert_eq!(
		fs::read_to_string(repository.note()).unwrap(),
		"the whole text"
	);
	assert!(repository.history().contains("cut"));
	assert!(!repository.backup().exists());
}

#[test]
fn restores_a_note_that_is_no_longer_there() {
	let repository = Repository::new();
	repository.leave_backup("the whole text");

	repository.recover();

	assert_eq!(
		fs::read_to_string(repository.note()).unwrap(),
		"the whole text"
	);
}

#[test]
fn discards_a_backup_that_was_never_completed() {
	let repository = Repository::new();
	fs::write(repository.note(), "kept").unwrap();
	let partial = repository.backup().with_file_name(".a.md.tmp");
	fs::create_dir_all(partial.parent().unwrap()).unwrap();
	fs::write(&partial, "par").unwrap();

	repository.recover();

	assert_eq!(fs::read_to_string(repository.note()).unwrap(), "kept");
	assert!(!partial.exists());
}

#[test]
fn deleting_a_note_drops_its_pending_backup() {
	let repository = Repository::new();
	fs::write(repository.note(), "text").unwrap();
	repository.leave_backup("text");

	repository.sink().delete("a.md").unwrap();
	repository.recover();

	assert!(!repository.note().exists());
}

#[test]
fn removes_temporary_files_left_in_the_state_folder() {
	let repository = Repository::new();
	let state = repository.directory.path().join(".notes");
	fs::create_dir_all(&state).unwrap();
	fs::write(state.join(".pinned.json.tmp"), "[").unwrap();
	fs::write(state.join("pinned.json"), "[]").unwrap();

	repository.recover();

	assert!(!state.join(".pinned.json.tmp").exists());
	assert_eq!(fs::read_to_string(state.join("pinned.json")).unwrap(), "[]");
}

#[test]
fn keeps_hidden_files_that_are_not_temporary() {
	let repository = Repository::new();
	let state = repository.directory.path().join(".notes");
	fs::create_dir_all(&state).unwrap();
	fs::write(state.join(".keep"), "x").unwrap();

	repository.recover();

	assert!(state.join(".keep").exists());
}
