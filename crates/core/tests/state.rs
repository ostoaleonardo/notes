use engine::repository::FsRepository;
use engine::state::RepositoryState;
use std::fs;
use std::sync::Arc;
use tempfile::TempDir;

fn state(directory: &TempDir) -> RepositoryState {
	RepositoryState::new(Arc::new(FsRepository::new(directory.path())))
}

#[test]
fn reads_nothing_before_the_first_write() {
	let directory = TempDir::new().unwrap();

	assert_eq!(state(&directory).read("pinned.json").unwrap(), None);
}

#[test]
fn writes_and_reads_back_the_same_json() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);

	store.write("pinned.json", r#"[{"path":"a.md"}]"#).unwrap();

	assert_eq!(
		store.read("pinned.json").unwrap().as_deref(),
		Some(r#"[{"path":"a.md"}]"#)
	);
	assert!(directory.path().join(".notes/pinned.json").is_file());
}

#[test]
fn deletes_a_state_file() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);

	store.write("recents.json", "{}").unwrap();
	store.delete("recents.json").unwrap();

	assert_eq!(store.read("recents.json").unwrap(), None);
}

#[test]
fn refuses_to_write_invalid_json() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);

	assert!(store.write("pinned.json", "[").is_err());
	assert!(!directory.path().join(".notes/pinned.json").exists());
}

#[test]
fn quarantines_a_corrupt_file_and_reads_nothing() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);

	fs::create_dir_all(directory.path().join(".notes")).unwrap();
	fs::write(directory.path().join(".notes/pinned.json"), "[").unwrap();

	assert_eq!(store.read("pinned.json").unwrap(), None);
	assert_eq!(
		fs::read_to_string(directory.path().join(".notes/pinned.json.corrupt")).unwrap(),
		"["
	);
}

#[test]
fn rejects_names_outside_the_state_folder() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);

	for name in [
		"",
		".json",
		"pinned",
		"../pinned.json",
		"a/b.json",
		"a\\b.json",
		"note.versions.json",
	] {
		assert!(store.read(name).is_err(), "read {name:?}");
		assert!(store.write(name, "{}").is_err(), "write {name:?}");
		assert!(store.delete(name).is_err(), "delete {name:?}");
	}
}
