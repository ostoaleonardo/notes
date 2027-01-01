use engine::engine::Engine;
use engine::source::{FsSource, RootReader};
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

#[test]
fn plans_the_notes_a_folder_rename_would_break() {
	let repository = TempDir::new().unwrap();
	let database = TempDir::new().unwrap();
	let engine = Engine::new(database.path().join("index.db"), "en").unwrap();
	let root = repository.path().to_str().unwrap();

	fs::create_dir_all(repository.path().join("trips")).unwrap();
	fs::write(repository.path().join("trips/map.png"), "x").unwrap();
	fs::write(
		repository.path().join("Plan.md"),
		"---\ntag: a\n---\n![a](trips/map.png)\n",
	)
	.unwrap();
	fs::write(repository.path().join("Other.md"), "![a](map.png)\n").unwrap();

	engine
		.sync("", &FsSource::new(repository.path()), &|_, _| {})
		.unwrap();

	let plan = engine
		.plan_retargets(root, "trips", "travel", &RootReader::new(repository.path()))
		.unwrap();

	assert_eq!(plan.len(), 1);
	assert_eq!(plan[0].path, "Plan.md");
	assert_eq!(plan[0].text, "---\ntag: a\n---\n![a](travel/map.png)\n");
}

#[test]
fn points_the_images_of_a_body_at_their_files() {
	let repository = TempDir::new().unwrap();
	let database = TempDir::new().unwrap();
	let engine = Engine::new(database.path().join("index.db"), "en").unwrap();
	let root = repository.path().to_str().unwrap();

	fs::create_dir_all(repository.path().join("a")).unwrap();
	fs::write(repository.path().join("a/my pic.png"), "x").unwrap();
	fs::write(repository.path().join("a/doc.pdf"), "x").unwrap();
	engine.refresh_attachments(root).unwrap();

	let body =
		"![t](<my pic.png> \"Title\") <img src=\"my%20pic.png\"> [p](my%20pic.png) [d](doc.pdf)";
	let found = engine.localize_images(root, "a/Note.md", body).unwrap();
	let uri = &found.uris[0];

	assert!(uri.ends_with("/a/my%20pic.png"));
	assert_eq!(
		found.text,
		format!("![t](<{uri}> \"Title\") <img src=\"{uri}\"> [p](my%20pic.png) [d](doc.pdf)")
	);
}

#[test]
fn plans_the_note_links_a_folder_rename_would_send_elsewhere() {
	let repository = TempDir::new().unwrap();
	let database = TempDir::new().unwrap();
	let engine = Engine::new(database.path().join("index.db"), "en").unwrap();
	let root = repository.path().to_str().unwrap();

	fs::create_dir_all(repository.path().join("trips")).unwrap();
	fs::write(repository.path().join("trips/Day.md"), "x\n").unwrap();
	fs::write(repository.path().join("Plan.md"), "[[trips/Day]]\n").unwrap();

	engine
		.sync("", &FsSource::new(repository.path()), &|_, _| {})
		.unwrap();
	engine
		.sync("trips", &FsSource::new(repository.path()), &|_, _| {})
		.unwrap();

	let plan = engine
		.plan_retargets(root, "trips", "travel", &RootReader::new(repository.path()))
		.unwrap();

	assert_eq!(plan.len(), 1);
	assert_eq!(plan[0].text, "[[travel/Day]]\n");
}
