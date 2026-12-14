use engine::engine::Engine;
use engine::error::Result;
use engine::source::{CreationSource, FsSink, FsSource, NoteSink};
use std::fs;
use std::sync::Arc;
use std::time::{Duration, UNIX_EPOCH};
use tempfile::TempDir;

const FOLDER: &str = "notes";
const MODIFIED: i64 = 1_700_000_000_000;
const CREATED: i64 = 1_600_000_000_000;

struct Platform(Option<i64>);

impl CreationSource for Platform {
	fn created(&self, filenames: &[String]) -> Result<Vec<Option<i64>>> {
		Ok(vec![self.0; filenames.len()])
	}
}

struct Repository {
	directory: TempDir,
	engine: Engine,
}

impl Repository {
	fn new() -> Self {
		let directory = TempDir::new().unwrap();
		fs::create_dir(directory.path().join(FOLDER)).unwrap();

		Self {
			engine: Engine::new(directory.path().join("index.db"), "en").unwrap(),
			directory,
		}
	}

	fn write(&self, filename: &str, text: &str, modified: i64) {
		let path = self.directory.path().join(FOLDER).join(filename);
		fs::write(&path, text).unwrap();
		let time = UNIX_EPOCH + Duration::from_millis(modified as u64);

		fs::File::options()
			.write(true)
			.open(path)
			.unwrap()
			.set_modified(time)
			.unwrap();
	}

	fn sync(&self, platform: Option<i64>) {
		let source = FsSource::new(self.directory.path().join(FOLDER))
			.with_creation(Arc::new(Platform(platform)));

		self.engine.sync(FOLDER, &source, &|_, _| {}).unwrap();
	}

	fn listed(&self) -> String {
		self.engine.list_notes(&[FOLDER.to_string()]).unwrap()
	}

	fn created(&self, expected: i64) -> bool {
		self.listed()
			.contains(&format!("\"createdAt\":{expected},"))
	}
}

#[test]
fn takes_the_date_the_platform_reports() {
	let repository = Repository::new();
	repository.write("a.md", "text", MODIFIED);

	repository.sync(Some(CREATED));

	assert!(repository.created(CREATED));
}

#[test]
fn takes_the_modification_date_when_the_platform_has_none() {
	let repository = Repository::new();
	repository.write("a.md", "text", MODIFIED);

	repository.sync(None);

	assert!(repository.created(MODIFIED));
}

#[test]
fn takes_the_modification_date_when_it_is_older_than_the_platform_one() {
	let repository = Repository::new();
	repository.write("a.md", "text", CREATED);

	repository.sync(Some(MODIFIED));

	assert!(repository.created(CREATED));
}

#[test]
fn keeps_the_known_date_when_the_file_is_replaced() {
	let repository = Repository::new();
	repository.write("a.md", "text", MODIFIED);
	repository.sync(Some(CREATED));
	repository.write("a.md", "replaced", MODIFIED + 1_000);

	repository.sync(Some(MODIFIED + 1_000));

	assert!(repository.created(CREATED));
}

#[test]
fn keeps_the_date_through_a_rename() {
	let repository = Repository::new();
	repository.write("a.md", "text", MODIFIED);
	repository.sync(Some(CREATED));
	let sink = FsSink::new(repository.directory.path(), FOLDER);

	repository
		.engine
		.rename_note(FOLDER, &sink, "a.md", "b.md", "text", None)
		.unwrap();

	assert!(sink.stat("b.md").unwrap().is_some());
	assert!(repository.created(CREATED));
}
