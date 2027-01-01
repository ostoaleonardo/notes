use engine::engine::Engine;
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
fn resolves_references_against_the_files_on_disk() {
	let repository = TempDir::new().unwrap();
	let database = TempDir::new().unwrap();
	let engine = Engine::new(database.path().join("index.db"), "en").unwrap();
	let root = repository.path().to_str().unwrap();

	fs::create_dir_all(repository.path().join("trips/img")).unwrap();

	for path in [
		"a.png",
		"trips/a.png",
		"trips/img/My Map.png",
		"trips/.hidden.png",
	] {
		fs::write(repository.path().join(path), "x").unwrap();
	}

	let resolve = || {
		let references = ["a.png", "img/my map.png", ".hidden.png"].map(String::from);

		engine
			.resolve_files(root, "trips/Note.md", &references)
			.unwrap()
			.into_iter()
			.map(|uri| uri.map(|uri| uri.split_once(root).unwrap().1.to_string()))
			.collect::<Vec<_>>()
	};

	engine.refresh_attachments(root).unwrap();
	assert_eq!(
		resolve(),
		[
			Some("/trips/a.png".to_string()),
			Some("/trips/img/My%20Map.png".to_string()),
			None
		]
	);

	fs::remove_dir_all(repository.path().join("trips")).unwrap();
	engine.refresh_attachments(root).unwrap();
	assert_eq!(resolve(), [Some("/a.png".to_string()), None, None]);
}
