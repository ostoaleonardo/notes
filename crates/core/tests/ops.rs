use engine::engine::Engine;
use engine::error::{Error, Result};
use engine::model::note_path;
use engine::ops::{MoveOutcome, MoveRequest, Repository};
use engine::repository::{FsRepository, RepositoryFiles};
use engine::source::{FsSink, FsSource};
use engine::state::RepositoryState;
use engine::versions::{NewVersion, RepositoryVersions};
use std::fs;
use std::io;
use std::sync::Arc;
use std::time::{Duration, UNIX_EPOCH};
use tempfile::TempDir;

const LOCALE: &str = "en";
const MAX_VERSIONS: usize = 200;
const TRASH: &str = ".trash";
const MODIFIED_SECONDS: u64 = 1_700_000_000;
const NON_EMPTY_STORE: &str = r#"{"entries":[{"id":"1"}]}"#;

struct Fixture {
	directory: TempDir,
	engine: Engine,
	ops: FsRepository,
	versions: RepositoryVersions,
	state: RepositoryState,
}

struct UnwritableState;

impl RepositoryFiles for UnwritableState {
	fn read_text(&self, _path: &str) -> Result<Option<String>> {
		Ok(Some(r#"[{"path":"Folder/a.md"}]"#.to_string()))
	}

	fn write_text(&self, _path: &str, _text: &str) -> Result<()> {
		Err(Error::Io(io::Error::other("write refused")))
	}

	fn delete_file(&self, _path: &str) -> Result<()> {
		Ok(())
	}

	fn list_files(&self, _directory: &str) -> Result<Vec<String>> {
		Ok(Vec::new())
	}
}

struct BrokenVersions;

impl RepositoryFiles for BrokenVersions {
	fn read_text(&self, _path: &str) -> Result<Option<String>> {
		Ok(Some(NON_EMPTY_STORE.to_string()))
	}

	fn write_text(&self, _path: &str, _text: &str) -> Result<()> {
		Err(Error::Io(io::Error::other("write refused")))
	}

	fn delete_file(&self, _path: &str) -> Result<()> {
		Ok(())
	}

	fn list_files(&self, _directory: &str) -> Result<Vec<String>> {
		Err(Error::Io(io::Error::other("list refused")))
	}
}

impl Fixture {
	fn new() -> Self {
		let directory = TempDir::new().unwrap();

		for folder in ["Folder", "Folder/Sub", "Other", ".notes"] {
			fs::create_dir_all(directory.path().join(folder)).unwrap();
		}

		let root = directory.path().to_path_buf();

		Self {
			engine: Engine::new(root.join("index.db"), LOCALE).unwrap(),
			ops: FsRepository::new(&root),
			versions: RepositoryVersions::new(Arc::new(FsRepository::new(&root))),
			state: RepositoryState::new(Arc::new(FsRepository::new(&root))),
			directory,
		}
	}

	fn repository(&self) -> Repository<'_> {
		Repository {
			ops: &self.ops,
			versions: &self.versions,
			state: &self.state,
		}
	}

	fn write(&self, path: &str, text: &str) {
		fs::write(self.directory.path().join(path), text).unwrap();

		let file = fs::File::options()
			.write(true)
			.open(self.directory.path().join(path))
			.unwrap();

		file.set_modified(UNIX_EPOCH + Duration::from_secs(MODIFIED_SECONDS))
			.unwrap();
	}

	fn sync(&self, path: &str) {
		let source = FsSource::new(self.directory.path().join(path));

		self.engine.sync(path, &source, &|_, _| {}).unwrap();
	}

	fn sink(&self, path: &str) -> FsSink {
		FsSink::new(self.directory.path(), path)
	}

	fn commit_version(&self, key: &str) {
		self.versions
			.commit(
				key,
				&NewVersion {
					id: "v1",
					title: "Title",
					created_at: 1_000,
					content: "text\n",
					max_versions: MAX_VERSIONS,
					max_age_ms: 0,
				},
			)
			.unwrap();
	}

	fn has_versions(&self, key: &str) -> bool {
		self.versions.read(key).unwrap().is_some()
	}

	fn indexed(&self) -> Vec<String> {
		let notes = self.engine.indexed_notes().unwrap();
		let mut paths: Vec<String> = notes
			.folder_paths
			.iter()
			.zip(&notes.filenames)
			.map(|(folder, filename)| note_path(folder, filename))
			.collect();

		paths.sort();

		paths
	}

	fn exists(&self, path: &str) -> bool {
		self.directory.path().join(path).exists()
	}

	fn read(&self, path: &str) -> String {
		fs::read_to_string(self.directory.path().join(path)).unwrap()
	}

	fn modified(&self, path: &str) -> std::time::SystemTime {
		fs::metadata(self.directory.path().join(path))
			.unwrap()
			.modified()
			.unwrap()
	}
}

fn populated() -> Fixture {
	let fixture = Fixture::new();

	fixture.write("Folder/a.md", "# A\n");
	fixture.write("Folder/Sub/b.md", "# B\n");
	fixture.write("Other/c.md", "# C\n");
	fixture.sync("Folder");
	fixture.sync("Folder/Sub");
	fixture.sync("Other");
	fixture.commit_version("Folder/a.md");
	fixture.commit_version("Folder/Sub/b.md");

	fixture
}

#[test]
fn renaming_a_folder_moves_it_and_renames_its_index_rows_and_versions() {
	let fixture = populated();

	let new_path = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder", "Renamed")
		.unwrap();

	assert_eq!(new_path, "Renamed");
	assert!(fixture.exists("Renamed/a.md"));
	assert!(fixture.exists("Renamed/Sub/b.md"));
	assert!(!fixture.exists("Folder"));
	assert_eq!(
		fixture.indexed(),
		["Other/c.md", "Renamed/Sub/b.md", "Renamed/a.md"]
	);
	assert!(fixture.has_versions("Renamed/a.md"));
	assert!(fixture.has_versions("Renamed/Sub/b.md"));
	assert!(!fixture.has_versions("Folder/a.md"));
	assert!(!fixture.has_versions("Folder/Sub/b.md"));
}

#[test]
fn renaming_a_nested_folder_keeps_the_parent_in_the_new_path() {
	let fixture = populated();

	let new_path = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder/Sub", "Inner")
		.unwrap();

	assert_eq!(new_path, "Folder/Inner");
	assert!(fixture.has_versions("Folder/Inner/b.md"));
	assert!(fixture.has_versions("Folder/a.md"));
	assert_eq!(
		fixture.indexed(),
		["Folder/Inner/b.md", "Folder/a.md", "Other/c.md"]
	);
}

#[test]
fn renaming_onto_an_existing_folder_changes_nothing() {
	let fixture = populated();

	let result = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder", "Other");

	assert!(matches!(result, Err(Error::AlreadyExists(_))));
	assert!(fixture.exists("Folder/a.md"));
	assert_eq!(
		fixture.indexed(),
		["Folder/Sub/b.md", "Folder/a.md", "Other/c.md"]
	);
	assert!(fixture.has_versions("Folder/a.md"));
}

#[test]
fn renaming_with_a_path_like_name_is_rejected_before_touching_anything() {
	let fixture = populated();

	let result = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder", "a/b");

	assert!(matches!(result, Err(Error::InvalidName(_))));
	assert!(fixture.exists("Folder/a.md"));
	assert_eq!(fixture.indexed().len(), 3);
}

#[test]
fn a_failing_versions_store_rolls_the_folder_rename_back() {
	let fixture = populated();
	let broken = RepositoryVersions::new(Arc::new(BrokenVersions));
	let ops = FsRepository::new(fixture.directory.path());
	let repository = Repository {
		ops: &ops,
		versions: &broken,
		state: &fixture.state,
	};

	let result = fixture
		.engine
		.rename_folder(&repository, "Folder", "Renamed");

	assert!(result.is_err());
	assert!(fixture.exists("Folder/a.md"));
	assert!(!fixture.exists("Renamed"));
}

#[test]
fn removing_a_folder_clears_rows_directory_and_versions() {
	let fixture = populated();

	fixture
		.engine
		.remove_folder(&fixture.repository(), "Folder", true)
		.unwrap();

	assert!(!fixture.exists("Folder"));
	assert_eq!(fixture.indexed(), ["Other/c.md"]);
	assert!(!fixture.has_versions("Folder/a.md"));
	assert!(!fixture.has_versions("Folder/Sub/b.md"));
}

#[test]
fn removing_a_folder_can_keep_its_versions() {
	let fixture = populated();

	fixture
		.engine
		.remove_folder(&fixture.repository(), "Folder/Sub", false)
		.unwrap();

	assert!(!fixture.exists("Folder/Sub"));
	assert!(fixture.has_versions("Folder/Sub/b.md"));
}

#[test]
fn trashing_a_note_moves_it_with_its_time_and_versions_and_drops_its_index_row() {
	let fixture = populated();
	let before = fixture.modified("Folder/a.md");

	let name = fixture
		.engine
		.trash_note(&fixture.repository(), "Folder", "a.md", TRASH)
		.unwrap();

	assert_eq!(name, "a.md");
	assert!(!fixture.exists("Folder/a.md"));
	assert_eq!(fixture.read(".trash/a.md"), "# A\n");
	assert_eq!(fixture.modified(".trash/a.md"), before);
	assert_eq!(fixture.indexed(), ["Folder/Sub/b.md", "Other/c.md"]);
	assert!(fixture.has_versions(".trash/a.md"));
	assert!(!fixture.has_versions("Folder/a.md"));
}

#[test]
fn trashing_a_second_note_with_the_same_name_picks_a_free_name() {
	let fixture = populated();

	fixture.write("Other/a.md", "# other\n");
	fixture
		.engine
		.trash_note(&fixture.repository(), "Folder", "a.md", TRASH)
		.unwrap();

	let name = fixture
		.engine
		.trash_note(&fixture.repository(), "Other", "a.md", TRASH)
		.unwrap();

	assert_eq!(name, "a (2).md");
	assert_eq!(fixture.read(".trash/a.md"), "# A\n");
	assert_eq!(fixture.read(".trash/a (2).md"), "# other\n");
}

#[test]
fn trashing_a_missing_note_fails_without_side_effects() {
	let fixture = populated();

	let result = fixture
		.engine
		.trash_note(&fixture.repository(), "Folder", "ghost.md", TRASH);

	assert!(matches!(result, Err(Error::Io(_))));
	assert_eq!(fixture.indexed().len(), 3);
	assert!(fixture.has_versions("Folder/a.md"));
}

#[test]
fn moving_a_note_updates_files_versions_and_both_index_folders() {
	let fixture = populated();
	let before = fixture.modified("Folder/a.md");

	let outcome = fixture
		.engine
		.move_note(
			&fixture.repository(),
			&MoveRequest {
				filename: "a.md",
				from_path: "Folder",
				to_path: "Other",
			},
			&fixture.sink("Other"),
		)
		.unwrap();

	let MoveOutcome::Moved(_) = outcome else {
		panic!("the note must move");
	};

	assert!(!fixture.exists("Folder/a.md"));
	assert_eq!(fixture.read("Other/a.md"), "# A\n");
	assert_eq!(fixture.modified("Other/a.md"), before);
	assert_eq!(
		fixture.indexed(),
		["Folder/Sub/b.md", "Other/a.md", "Other/c.md"]
	);
	assert!(fixture.has_versions("Other/a.md"));
	assert!(!fixture.has_versions("Folder/a.md"));
}

#[test]
fn moving_onto_an_existing_note_changes_nothing() {
	let fixture = populated();

	fixture.write("Other/a.md", "# theirs\n");

	let outcome = fixture
		.engine
		.move_note(
			&fixture.repository(),
			&MoveRequest {
				filename: "a.md",
				from_path: "Folder",
				to_path: "Other",
			},
			&fixture.sink("Other"),
		)
		.unwrap();

	assert_eq!(outcome, MoveOutcome::TargetExists);
	assert_eq!(fixture.read("Folder/a.md"), "# A\n");
	assert_eq!(fixture.read("Other/a.md"), "# theirs\n");
	assert!(fixture.has_versions("Folder/a.md"));
}

#[test]
fn moving_a_missing_note_reports_it() {
	let fixture = populated();

	let outcome = fixture
		.engine
		.move_note(
			&fixture.repository(),
			&MoveRequest {
				filename: "ghost.md",
				from_path: "Folder",
				to_path: "Other",
			},
			&fixture.sink("Other"),
		)
		.unwrap();

	assert_eq!(outcome, MoveOutcome::SourceMissing);
}

#[test]
fn a_failing_versions_store_puts_the_moved_note_back() {
	let fixture = populated();
	let broken = RepositoryVersions::new(Arc::new(BrokenVersions));
	let ops = FsRepository::new(fixture.directory.path());
	let repository = Repository {
		ops: &ops,
		versions: &broken,
		state: &fixture.state,
	};

	let result = fixture.engine.move_note(
		&repository,
		&MoveRequest {
			filename: "a.md",
			from_path: "Folder",
			to_path: "Other",
		},
		&fixture.sink("Other"),
	);

	assert!(result.is_err());
	assert!(fixture.exists("Folder/a.md"));
	assert!(!fixture.exists("Other/a.md"));
	assert_eq!(
		fixture.indexed(),
		["Folder/Sub/b.md", "Folder/a.md", "Other/c.md"]
	);
}

#[test]
fn renaming_to_a_name_that_differs_only_in_case_from_a_sibling_is_refused() {
	let fixture = populated();

	let result = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder", "other");

	assert!(matches!(result, Err(Error::AlreadyExists(_))));
	assert!(fixture.exists("Folder/a.md"));
	assert_eq!(
		fixture.indexed(),
		["Folder/Sub/b.md", "Folder/a.md", "Other/c.md"]
	);
}

#[test]
fn renaming_to_a_different_case_of_the_same_folder_is_rejected() {
	let fixture = populated();

	let result = fixture
		.engine
		.rename_folder(&fixture.repository(), "Folder", "FOLDER");

	assert!(matches!(result, Err(Error::AlreadyExists(_))));
	assert!(fixture.exists("Folder/a.md"));
}

#[test]
fn moving_onto_a_note_that_differs_only_in_case_is_refused() {
	let fixture = populated();

	fixture.write("Other/A.MD", "# theirs\n");

	let outcome = fixture
		.engine
		.move_note(
			&fixture.repository(),
			&MoveRequest {
				filename: "a.md",
				from_path: "Folder",
				to_path: "Other",
			},
			&fixture.sink("Other"),
		)
		.unwrap();

	assert_eq!(outcome, MoveOutcome::TargetExists);
	assert_eq!(fixture.read("Folder/a.md"), "# A\n");
}

#[test]
fn trashing_picks_a_free_name_even_when_the_trash_has_the_same_name_in_another_case() {
	let fixture = populated();

	fixture.write("Other/A.md", "# upper\n");
	fixture
		.engine
		.trash_note(&fixture.repository(), "Other", "A.md", TRASH)
		.unwrap();

	let name = fixture
		.engine
		.trash_note(&fixture.repository(), "Folder", "a.md", TRASH)
		.unwrap();

	assert_eq!(name, "a (2).md");
}

const PINNED: &str = "pinned.json";
const PINNED_NOTE: &str =
	r#"[{"path":"Folder/a.md"},{"path":"Folder/Sub/b.md"},{"path":"Other/c.md"}]"#;

fn put_state(fixture: &Fixture, name: &str, text: &str) {
	fixture.state.write(name, text).unwrap();
}

fn pinned_paths(fixture: &Fixture) -> Vec<String> {
	let text = fixture.state.read(PINNED).unwrap().unwrap();
	let items: Vec<serde_json::Value> = serde_json::from_str(&text).unwrap();

	items
		.iter()
		.map(|item| item["path"].as_str().unwrap().to_string())
		.collect()
}

mod state_paths {
	use super::*;

	fn move_a(fixture: &Fixture, repository: &Repository<'_>) -> MoveOutcome {
		fixture
			.engine
			.move_note(
				repository,
				&MoveRequest {
					filename: "a.md",
					from_path: "Folder",
					to_path: "Other",
				},
				&fixture.sink("Other"),
			)
			.unwrap()
	}

	#[test]
	fn renaming_a_folder_rewrites_the_paths_of_its_subtree_in_the_state_files() {
		let fixture = populated();

		put_state(&fixture, PINNED, PINNED_NOTE);
		fixture
			.engine
			.rename_folder(&fixture.repository(), "Folder", "Renamed")
			.unwrap();

		assert_eq!(
			pinned_paths(&fixture),
			["Renamed/a.md", "Renamed/Sub/b.md", "Other/c.md"]
		);
	}

	#[test]
	fn renaming_a_folder_succeeds_even_when_the_state_cannot_be_written() {
		let fixture = populated();
		let state = RepositoryState::new(Arc::new(UnwritableState));
		let repository = Repository {
			ops: &fixture.ops,
			versions: &fixture.versions,
			state: &state,
		};

		let renamed = fixture
			.engine
			.rename_folder(&repository, "Folder", "Renamed")
			.unwrap();

		assert_eq!(renamed, "Renamed");
		assert!(fixture.exists("Renamed/a.md"));
	}

	#[test]
	fn a_rolled_back_folder_rename_leaves_the_state_files_untouched() {
		let fixture = populated();
		let broken = RepositoryVersions::new(Arc::new(BrokenVersions));
		let repository = Repository {
			ops: &fixture.ops,
			versions: &broken,
			state: &fixture.state,
		};

		put_state(&fixture, PINNED, PINNED_NOTE);
		fixture
			.engine
			.rename_folder(&repository, "Folder", "Renamed")
			.unwrap_err();

		assert_eq!(
			pinned_paths(&fixture),
			["Folder/a.md", "Folder/Sub/b.md", "Other/c.md"]
		);
	}

	#[test]
	fn moving_a_note_rewrites_its_path_in_the_state_files() {
		let fixture = populated();

		put_state(&fixture, PINNED, PINNED_NOTE);

		let outcome = move_a(&fixture, &fixture.repository());

		assert!(matches!(outcome, MoveOutcome::Moved(_)));
		assert_eq!(
			pinned_paths(&fixture),
			["Other/a.md", "Folder/Sub/b.md", "Other/c.md"]
		);
	}

	#[test]
	fn a_move_onto_an_existing_note_leaves_the_state_files_untouched() {
		let fixture = populated();

		fixture.write("Other/a.md", "# theirs\n");
		put_state(&fixture, PINNED, PINNED_NOTE);

		let outcome = move_a(&fixture, &fixture.repository());

		assert_eq!(outcome, MoveOutcome::TargetExists);
		assert_eq!(pinned_paths(&fixture)[0], "Folder/a.md");
	}

	#[test]
	fn a_rolled_back_move_leaves_the_state_files_untouched() {
		let fixture = populated();
		let broken = RepositoryVersions::new(Arc::new(BrokenVersions));
		let repository = Repository {
			ops: &fixture.ops,
			versions: &broken,
			state: &fixture.state,
		};

		put_state(&fixture, PINNED, PINNED_NOTE);

		fixture
			.engine
			.move_note(
				&repository,
				&MoveRequest {
					filename: "a.md",
					from_path: "Folder",
					to_path: "Other",
				},
				&fixture.sink("Other"),
			)
			.unwrap_err();

		assert_eq!(pinned_paths(&fixture)[0], "Folder/a.md");
	}

	#[test]
	fn trashing_a_note_leaves_the_state_files_untouched() {
		let fixture = populated();

		put_state(&fixture, PINNED, PINNED_NOTE);
		fixture
			.engine
			.trash_note(&fixture.repository(), "Folder", "a.md", TRASH)
			.unwrap();

		assert_eq!(
			pinned_paths(&fixture),
			["Folder/a.md", "Folder/Sub/b.md", "Other/c.md"]
		);
	}
}
