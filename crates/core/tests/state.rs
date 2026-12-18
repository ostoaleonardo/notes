use engine::error::Result;
use engine::repository::{FsRepository, RepositoryFiles, keep_copy};
use engine::state::RepositoryState;
use std::fs;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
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

struct CountingFiles {
	text: Mutex<Option<String>>,
	writes: AtomicUsize,
}

impl RepositoryFiles for CountingFiles {
	fn read_text(&self, _path: &str) -> Result<Option<String>> {
		Ok(self.text.lock().unwrap().clone())
	}

	fn write_text(&self, _path: &str, text: &str) -> Result<()> {
		*self.text.lock().unwrap() = Some(text.to_string());
		self.writes.fetch_add(1, Ordering::SeqCst);

		Ok(())
	}

	fn delete_file(&self, _path: &str) -> Result<()> {
		Ok(())
	}

	fn list_files(&self, _directory: &str) -> Result<Vec<String>> {
		Ok(Vec::new())
	}
}

#[test]
fn does_not_rewrite_a_copy_that_already_holds_the_same_text() {
	let files = CountingFiles {
		text: Mutex::new(None),
		writes: AtomicUsize::new(0),
	};

	keep_copy(&files, "pinned.json.corrupt", "[").unwrap();
	keep_copy(&files, "pinned.json.corrupt", "[").unwrap();

	assert_eq!(files.writes.load(Ordering::SeqCst), 1);
}

#[test]
fn replaces_the_damaged_copy_when_the_file_is_damaged_in_another_way() {
	let directory = TempDir::new().unwrap();
	let store = state(&directory);
	let notes = directory.path().join(".notes");

	fs::create_dir_all(&notes).unwrap();
	fs::write(notes.join("pinned.json"), "[").unwrap();
	store.read("pinned.json").unwrap();
	fs::write(notes.join("pinned.json"), "{").unwrap();

	store.read("pinned.json").unwrap();

	assert_eq!(
		fs::read_to_string(notes.join("pinned.json.corrupt")).unwrap(),
		"{"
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

mod rewrite_path {
	use engine::state::paths::rewrite_path;

	#[test]
	fn replaces_a_path_that_matches_exactly() {
		assert_eq!(rewrite_path("Work", "Work", "Jobs"), "Jobs");
	}

	#[test]
	fn replaces_the_prefix_of_a_path_inside_the_folder() {
		assert_eq!(
			rewrite_path("Work/a/x.md", "Work", "Jobs/Old"),
			"Jobs/Old/a/x.md"
		);
	}

	#[test]
	fn leaves_a_sibling_that_only_shares_the_prefix() {
		assert_eq!(
			rewrite_path("Workshop/x.md", "Work", "Jobs"),
			"Workshop/x.md"
		);
	}

	#[test]
	fn leaves_every_path_when_the_source_is_empty() {
		assert_eq!(rewrite_path("a.md", "", "Jobs"), "a.md");
	}
}

mod rewrite_paths {
	use super::*;
	use serde_json::{Value, json};

	fn put(directory: &TempDir, name: &str, text: &str) {
		fs::create_dir_all(directory.path().join(".notes")).unwrap();
		fs::write(directory.path().join(".notes").join(name), text).unwrap();
	}

	fn stored(directory: &TempDir, name: &str) -> Value {
		let text = fs::read_to_string(directory.path().join(".notes").join(name)).unwrap();

		serde_json::from_str(&text).unwrap()
	}

	fn raw(directory: &TempDir, name: &str) -> String {
		fs::read_to_string(directory.path().join(".notes").join(name)).unwrap()
	}

	#[test]
	fn rewrites_the_path_of_every_pinned_item_and_keeps_the_other_fields() {
		let directory = TempDir::new().unwrap();

		put(
			&directory,
			"pinned.json",
			r#"[{"path":"Work/a.md","type":"file","at":1},{"path":"Other/b.md"},{"type":"tag"},7]"#,
		);
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(
			stored(&directory, "pinned.json"),
			json!([
				{ "path": "Jobs/a.md", "type": "file", "at": 1 },
				{ "path": "Other/b.md" },
				{ "type": "tag" },
				7
			])
		);
	}

	#[test]
	fn rewrites_the_active_note_and_the_recents_dropping_repeats() {
		let directory = TempDir::new().unwrap();

		put(
			&directory,
			"recents.json",
			r#"{"active":"Work/a.md","recents":["Work/a.md","Jobs/a.md","Other/b.md",3],"extra":true}"#,
		);
		state(&directory)
			.rewrite_paths("Work/a.md", "Jobs/a.md")
			.unwrap();

		assert_eq!(
			stored(&directory, "recents.json"),
			json!({ "active": "Jobs/a.md", "recents": ["Jobs/a.md", "Other/b.md", 3], "extra": true })
		);
	}

	#[test]
	fn rewrites_the_collapsed_folders_of_the_drawer() {
		let directory = TempDir::new().unwrap();

		put(
			&directory,
			"drawer.json",
			r#"{"collapsed":["Work","Work/Sub","Other"],"sort":"name"}"#,
		);
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(
			stored(&directory, "drawer.json"),
			json!({ "collapsed": ["Jobs", "Jobs/Sub", "Other"], "sort": "name" })
		);
	}

	#[test]
	fn rewrites_the_daily_note_folder() {
		let directory = TempDir::new().unwrap();

		put(
			&directory,
			"daily-notes.json",
			r#"{"folder":"Work/Daily","format":"YYYY"}"#,
		);
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(
			stored(&directory, "daily-notes.json"),
			json!({ "folder": "Jobs/Daily", "format": "YYYY" })
		);
	}

	#[test]
	fn rewrites_the_two_folder_settings_of_the_repository() {
		let directory = TempDir::new().unwrap();

		put(
			&directory,
			"repository.json",
			r#"{"newFileFolderPath":"Work","attachmentFolderPath":"Work/files","sort":"a"}"#,
		);
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(
			stored(&directory, "repository.json"),
			json!({
				"newFileFolderPath": "Jobs",
				"attachmentFolderPath": "Jobs/files",
				"sort": "a"
			})
		);
	}

	#[test]
	fn does_not_write_a_file_when_nothing_matches() {
		let directory = TempDir::new().unwrap();
		let original = "{\"collapsed\": [\"Other\"]}";

		put(&directory, "drawer.json", original);
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(raw(&directory, "drawer.json"), original);
	}

	#[test]
	fn leaves_a_corrupt_file_untouched_without_quarantining_it() {
		let directory = TempDir::new().unwrap();

		put(&directory, "pinned.json", "[{");
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(raw(&directory, "pinned.json"), "[{");
		assert!(!directory.path().join(".notes/pinned.json.corrupt").exists());
	}

	#[test]
	fn leaves_files_whose_shape_is_not_the_expected_one() {
		let directory = TempDir::new().unwrap();

		put(&directory, "drawer.json", r#"{"collapsed":"Work"}"#);
		put(&directory, "pinned.json", r#"{"path":"Work"}"#);
		put(&directory, "recents.json", "[\"Work\"]");
		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert_eq!(raw(&directory, "drawer.json"), r#"{"collapsed":"Work"}"#);
		assert_eq!(raw(&directory, "pinned.json"), r#"{"path":"Work"}"#);
		assert_eq!(raw(&directory, "recents.json"), "[\"Work\"]");
	}

	#[test]
	fn skips_the_files_that_do_not_exist() {
		let directory = TempDir::new().unwrap();

		state(&directory).rewrite_paths("Work", "Jobs").unwrap();

		assert!(!directory.path().join(".notes").exists());
	}

	#[test]
	fn does_nothing_when_the_source_is_empty_or_equals_the_target() {
		let directory = TempDir::new().unwrap();
		let original = r#"{"collapsed":["Work"]}"#;

		put(&directory, "drawer.json", original);
		state(&directory).rewrite_paths("", "Jobs").unwrap();
		state(&directory).rewrite_paths("Work", "Work").unwrap();

		assert_eq!(raw(&directory, "drawer.json"), original);
	}

	#[test]
	fn rewrites_the_other_files_even_when_one_cannot_be_written() {
		let directory = TempDir::new().unwrap();

		put(&directory, "daily-notes.json", r#"{"folder":"Work"}"#);
		put(&directory, "drawer.json", r#"{"collapsed":["Work"]}"#);
		fs::create_dir_all(directory.path().join(".notes/pinned.json")).unwrap();
		state(&directory).rewrite_paths("Work", "Jobs").unwrap_err();

		assert_eq!(
			stored(&directory, "daily-notes.json"),
			json!({ "folder": "Jobs" })
		);
		assert_eq!(
			stored(&directory, "drawer.json"),
			json!({ "collapsed": ["Jobs"] })
		);
	}
}

mod update {
	use super::*;

	const REGISTER: &str = r#"{"type":"register","path":"b.md"}"#;

	#[test]
	fn applies_the_action_to_what_is_on_disk() {
		let directory = TempDir::new().unwrap();
		let store = state(&directory);

		store
			.write("recents.json", r#"{"active":"a.md","recents":["a.md"]}"#)
			.unwrap();
		store.update("recents.json", REGISTER).unwrap();

		assert_eq!(
			store.read("recents.json").unwrap().as_deref(),
			Some(r#"{"active":"b.md","recents":["b.md","a.md"]}"#)
		);
	}

	#[test]
	fn pinning_over_a_corrupt_file_starts_from_empty_and_keeps_the_damaged_text() {
		let directory = TempDir::new().unwrap();
		let notes = directory.path().join(".notes");

		fs::create_dir_all(&notes).unwrap();
		fs::write(notes.join("pinned.json"), "{bad").unwrap();

		state(&directory)
			.update(
				"pinned.json",
				r#"{"type":"setPaths","paths":["a.md"],"now":1}"#,
			)
			.unwrap();

		let pinned = fs::read_to_string(notes.join("pinned.json")).unwrap();

		assert!(pinned.contains(r#""path":"a.md""#));
		assert_eq!(
			fs::read_to_string(notes.join("pinned.json.corrupt")).unwrap(),
			"{bad"
		);
	}

	#[test]
	fn starts_from_the_defaults_without_a_file() {
		let directory = TempDir::new().unwrap();

		let next = state(&directory).update("recents.json", REGISTER).unwrap();

		assert_eq!(next, r#"{"active":"b.md","recents":["b.md"]}"#);
	}

	#[test]
	fn does_not_write_when_nothing_changes() {
		let directory = TempDir::new().unwrap();
		let store = state(&directory);

		store.update("recents.json", r#"{"type":"clear"}"#).unwrap();

		assert_eq!(store.read("recents.json").unwrap(), None);
	}
}
