use engine::repository::FsRepository;
use engine::state::RepositoryState;
use engine::state::documents::apply;
use serde_json::{Value, json};
use std::sync::Arc;
use std::time::Instant;

const ROUNDS: u32 = 500;

fn paths(count: usize) -> Vec<String> {
	(0..count)
		.map(|number| format!("Work/Folder {number}/Note.md"))
		.collect()
}

fn documents() -> [(&'static str, Value); 5] {
	let pinned: Vec<Value> = paths(100)
		.into_iter()
		.map(|path| json!({ "type": "file", "path": path, "ctime": 1 }))
		.collect();

	[
		("pinned.json", Value::Array(pinned)),
		(
			"recents.json",
			json!({ "active": "Work/a.md", "recents": paths(50) }),
		),
		(
			"drawer.json",
			json!({ "sort": "name-asc", "collapsed": paths(500) }),
		),
		("daily-notes.json", json!({ "folder": "Work/Daily" })),
		("repository.json", json!({ "newFileFolderPath": "Work" })),
	]
}

#[test]
#[ignore]
fn times_reading_and_renaming_over_the_state_files() {
	let directory = tempfile::tempdir().unwrap();
	let state = RepositoryState::new(Arc::new(FsRepository::new(directory.path())));

	for (name, document) in documents() {
		state.write(name, &document.to_string()).unwrap();
	}

	let start = Instant::now();
	for _ in 0..ROUNDS {
		for (name, _) in documents() {
			state.read(name).unwrap();
		}
	}
	println!("read 5 documents {:?}", start.elapsed() / ROUNDS);

	let start = Instant::now();
	for round in 0..ROUNDS {
		let (from, to) = [("Work", "Jobs"), ("Jobs", "Work")][(round % 2) as usize];

		state.rewrite_paths(from, to).unwrap();
	}
	println!("rename rewrite {:?}", start.elapsed() / ROUNDS);
}

#[test]
#[ignore]
fn times_one_action_over_each_document() {
	let [pinned, recents, drawer, daily, _] = documents();
	let actions = [
		(pinned, r#"{"type":"setPaths","paths":["a.md"],"now":1}"#),
		(recents, r#"{"type":"register","path":"a.md"}"#),
		(drawer, r#"{"type":"set","view":"tags"}"#),
		(daily, r#"{"type":"set","format":"YYYY"}"#),
	];

	for ((name, document), action) in actions {
		let json = document.to_string();
		let start = Instant::now();

		for _ in 0..ROUNDS {
			apply(name, &json, action).unwrap();
		}

		println!("apply {name} {:?}", start.elapsed() / ROUNDS);
	}
}
