use engine::engine::Engine;
use engine::source::FsSource;
use engine::syntax::parse_note;
use serde_json::Value;
use std::fs;
use tempfile::TempDir;

const CASES: &str = include_str!("fixtures/file_refs.json");

#[test]
fn finds_the_files_each_case_refers_to() {
	let cases: Value = serde_json::from_str(CASES).unwrap();

	for case in cases.as_array().unwrap() {
		let found: Vec<String> = parse_note(case["text"].as_str().unwrap())
			.file_refs
			.into_iter()
			.map(|reference| reference.name)
			.collect();
		let expected: Vec<&str> = case["files"]
			.as_array()
			.unwrap()
			.iter()
			.map(|file| file.as_str().unwrap())
			.collect();

		assert_eq!(found, expected, "{}", case["name"]);
	}
}

#[test]
fn keeps_the_attachments_of_a_folder_in_step_with_the_disk() {
	let folder = TempDir::new().unwrap();
	let database = TempDir::new().unwrap();
	let engine = Engine::new(database.path().join("index.db"), "en").unwrap();
	let source = FsSource::new(folder.path());
	let sync = || engine.sync("media", &source, &|_, _| {}).unwrap();

	for name in ["b.png", "a.pdf", ".hidden.png", "note.md", "other.bin"] {
		fs::write(folder.path().join(name), "x").unwrap();
	}

	sync();
	assert_eq!(engine.attachments_of("media").unwrap(), ["a.pdf", "b.png"]);

	fs::remove_file(folder.path().join("a.pdf")).unwrap();
	sync();
	assert_eq!(engine.attachments_of("media").unwrap(), ["b.png"]);
}
