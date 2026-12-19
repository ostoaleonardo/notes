use engine::engine::Engine;
use engine::error::{Error, Result};
use engine::model::{NoteFile, NoteInput, note_path};
use engine::search::{Node, SearchRequest, Sort, UnindexedNote};
use engine::source::NoteReader;
use serde_json::Value;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::PathBuf;
use std::sync::Arc;
use std::sync::atomic::{AtomicUsize, Ordering};
use tempfile::TempDir;

const ROOT_FOLDER: &str = "";
const STEP_SIZE: usize = 7;

struct MapSource {
	texts: HashMap<String, String>,
}

impl NoteReader for MapSource {
	fn read(&self, files: &[&NoteFile]) -> Result<Vec<Option<String>>> {
		Ok(files
			.iter()
			.map(|file| self.texts.get(&file.path()).cloned())
			.collect())
	}
}

fn fixture() -> Value {
	let path = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("tests/fixtures/search.json");

	serde_json::from_str(&fs::read_to_string(path).expect("search.json")).expect("valid json")
}

fn text(value: &Value) -> String {
	value.as_str().expect("string").to_string()
}

#[test]
fn finds_the_same_notes_as_the_reference_evaluator_through_the_index() {
	let fixture = fixture();
	let notes = fixture["notes"].as_array().expect("notes");
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

	let mut by_folder: HashMap<String, Vec<NoteInput>> = HashMap::new();
	let mut texts = HashMap::new();
	let mut path_of: HashMap<(String, String), String> = HashMap::new();

	for note in notes {
		let folder = note["folder"].as_str().unwrap_or_default().to_string();
		let filename = text(&note["filename"]);
		let file = text(&note["file"]);

		texts.insert(note_path(&folder, &filename), file.clone());
		path_of.insert((folder.clone(), filename.clone()), text(&note["path"]));
		by_folder.entry(folder).or_default().push(NoteInput {
			filename,
			modified: 1,
			size: file.len() as i64,
			text: file,
			created: None,
		});
	}

	let folder_paths: Vec<String> = by_folder.keys().cloned().collect();

	for (folder_path, inputs) in by_folder {
		engine.write(&folder_path, inputs).unwrap();
	}

	let pinned_paths: HashSet<String> = fixture["pinned"]
		.as_array()
		.expect("pinned")
		.iter()
		.map(text)
		.collect();
	let pinned: HashSet<String> = path_of
		.iter()
		.filter(|(_, path)| pinned_paths.contains(*path))
		.map(|((folder_path, filename), _)| note_path(folder_path, filename))
		.collect();
	let source: Arc<dyn NoteReader> = Arc::new(MapSource { texts });
	let mut checked = 0;

	for case in fixture["cases"].as_array().expect("cases") {
		let query = text(&case["query"]);
		let node: Node = serde_json::from_value(case["ast"].clone()).expect("ast");
		let request = SearchRequest {
			query: node,
			sort: Sort::NameAsc,
			folder_paths: folder_paths.clone(),
			pinned: pinned.clone(),
			match_case: case["matchCase"].as_bool().expect("matchCase"),
			unindexed: Vec::new(),
		};

		let session = engine
			.search(request, source.clone())
			.unwrap_or_else(|error| panic!("{query}: {error}"));

		let mut found: Vec<String> = Vec::new();

		loop {
			let step = session.step(STEP_SIZE).unwrap();

			found.extend(
				step.matches.iter().map(|note| {
					path_of[&(note.folder_path.clone(), note.filename.clone())].clone()
				}),
			);

			if step.done {
				break;
			}
		}

		let mut expected: Vec<String> = case["expected"]
			.as_array()
			.expect("expected")
			.iter()
			.map(text)
			.collect();

		found.sort();
		expected.sort();

		assert_eq!(found, expected, "query {query}");
		checked += 1;
	}

	assert!(checked > 600, "only {checked} cases checked");
}

#[test]
fn stops_when_cancelled_and_reports_unsupported_regexes() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let source: Arc<dyn NoteReader> = Arc::new(MapSource {
		texts: HashMap::new(),
	});
	let request = |query: Node| SearchRequest {
		query,
		sort: Sort::NameAsc,
		folder_paths: vec![ROOT_FOLDER.to_string()],
		pinned: HashSet::new(),
		match_case: false,
		unindexed: Vec::new(),
	};

	let unsupported = Node::Regex {
		pattern: "(".to_string(),
	};
	assert!(matches!(
		engine.search(request(unsupported), source.clone()),
		Err(Error::InvalidQuery(_))
	));

	engine
		.write(
			ROOT_FOLDER,
			vec![NoteInput {
				filename: "a.md".to_string(),
				modified: 1,
				size: 1,
				text: "a".to_string(),
				created: None,
			}],
		)
		.unwrap();

	let session = engine
		.search(
			request(Node::And {
				children: Vec::new(),
			}),
			source,
		)
		.unwrap();

	session.cancel();

	let step = session.step(10).unwrap();

	assert!(step.done);
	assert!(step.matches.is_empty());
}

struct CountingSource {
	text: String,
	reads: AtomicUsize,
}

impl NoteReader for CountingSource {
	fn read(&self, files: &[&NoteFile]) -> Result<Vec<Option<String>>> {
		self.reads.fetch_add(files.len(), Ordering::Relaxed);

		Ok(files.iter().map(|_| Some(self.text.clone())).collect())
	}
}

#[test]
fn reports_how_many_candidates_each_step_scanned() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let source: Arc<dyn NoteReader> = Arc::new(CountingSource {
		text: "hello".to_string(),
		reads: AtomicUsize::new(0),
	});
	let notes = (0..5)
		.map(|index| NoteInput {
			filename: format!("{index}.md"),
			modified: 1,
			size: 5,
			text: "hello".to_string(),
			created: None,
		})
		.collect();

	engine.write(ROOT_FOLDER, notes).unwrap();

	let session = engine
		.search(
			SearchRequest {
				query: Node::Text {
					value: "hello".to_string(),
					phrase: false,
				},
				sort: Sort::NameAsc,
				folder_paths: vec![ROOT_FOLDER.to_string()],
				pinned: HashSet::new(),
				match_case: false,
				unindexed: Vec::new(),
			},
			source,
		)
		.unwrap();

	let first = session.step(2).unwrap();
	let second = session.step(2).unwrap();
	let last = session.step(2).unwrap();
	let after = session.step(2).unwrap();

	assert_eq!((first.scanned, first.total, first.done), (2, 5, false));
	assert_eq!((second.scanned, second.total, second.done), (4, 5, false));
	assert_eq!((last.scanned, last.total, last.done), (5, 5, true));
	assert_eq!((after.scanned, after.total, after.done), (5, 5, true));
}

const CANCEL_NOTES: usize = 20;
const CANCEL_STEP: usize = 5;

#[test]
fn stops_reading_notes_once_cancelled_between_steps() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let source = Arc::new(CountingSource {
		text: "hello".to_string(),
		reads: AtomicUsize::new(0),
	});
	let notes = (0..CANCEL_NOTES)
		.map(|index| NoteInput {
			filename: format!("{index}.md"),
			modified: 1,
			size: 5,
			text: "hello".to_string(),
			created: None,
		})
		.collect();

	engine.write(ROOT_FOLDER, notes).unwrap();

	let session = engine
		.search(
			SearchRequest {
				query: Node::Text {
					value: "hello".to_string(),
					phrase: false,
				},
				sort: Sort::NameAsc,
				folder_paths: vec![ROOT_FOLDER.to_string()],
				pinned: HashSet::new(),
				match_case: false,
				unindexed: Vec::new(),
			},
			source.clone(),
		)
		.unwrap();

	session.step(CANCEL_STEP).unwrap();
	session.cancel();

	let after = session.step(CANCEL_STEP).unwrap();

	assert!(after.done);
	assert!(after.matches.is_empty());
	assert_eq!(after.scanned, CANCEL_STEP);
	assert_eq!(source.reads.load(Ordering::Relaxed), CANCEL_STEP);
}

fn note_at(modified: i64) -> NoteInput {
	NoteInput {
		filename: "a.md".to_string(),
		modified,
		size: 5,
		text: "hello".to_string(),
		created: None,
	}
}

#[test]
fn reuses_cached_bodies_until_the_file_changes() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let source = Arc::new(CountingSource {
		text: "hello".to_string(),
		reads: AtomicUsize::new(0),
	});
	let search = |source: &Arc<CountingSource>| {
		let request = SearchRequest {
			query: Node::Text {
				value: "hello".to_string(),
				phrase: false,
			},
			sort: Sort::NameAsc,
			folder_paths: vec![ROOT_FOLDER.to_string()],
			pinned: HashSet::new(),
			match_case: false,
			unindexed: Vec::new(),
		};
		let session = engine.search(request, source.clone()).unwrap();

		session.step(10).unwrap().matches.len()
	};

	engine.write(ROOT_FOLDER, vec![note_at(1)]).unwrap();

	assert_eq!(search(&source), 1);
	assert_eq!(search(&source), 1);
	assert_eq!(source.reads.load(Ordering::Relaxed), 1);

	engine.write(ROOT_FOLDER, vec![note_at(2)]).unwrap();

	assert_eq!(search(&source), 1);
	assert_eq!(source.reads.load(Ordering::Relaxed), 2);
}

#[test]
fn warming_fills_the_cache_before_the_first_search() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let source = Arc::new(CountingSource {
		text: "hello".to_string(),
		reads: AtomicUsize::new(0),
	});

	engine.write(ROOT_FOLDER, vec![note_at(1)]).unwrap();

	let warmup = engine
		.warm(&[ROOT_FOLDER.to_string()], source.clone())
		.unwrap();

	assert!(warmup.step(10).unwrap());
	assert_eq!(source.reads.load(Ordering::Relaxed), 1);

	let request = SearchRequest {
		query: Node::Text {
			value: "hello".to_string(),
			phrase: false,
		},
		sort: Sort::NameAsc,
		folder_paths: vec![ROOT_FOLDER.to_string()],
		pinned: HashSet::new(),
		match_case: false,
		unindexed: Vec::new(),
	};
	let session = engine.search(request, source.clone()).unwrap();

	assert_eq!(session.step(10).unwrap().matches.len(), 1);
	assert_eq!(source.reads.load(Ordering::Relaxed), 1);
}

fn indexed_note(filename: &str, modified: i64) -> NoteInput {
	NoteInput {
		filename: filename.to_string(),
		modified,
		size: 5,
		text: "hello".to_string(),
		created: None,
	}
}

fn unindexed_note(filename: &str, title: &str, tags: &[&str]) -> UnindexedNote {
	UnindexedNote {
		folder_path: ROOT_FOLDER.to_string(),
		filename: filename.to_string(),
		title: title.to_string(),
		modified: 9,
		created: 9,
		size: 0,
		tags: tags.iter().map(|tag| tag.to_string()).collect(),
		properties: serde_json::Map::new(),
	}
}

fn run_with(
	engine: &Engine,
	query: Node,
	unindexed: Vec<UnindexedNote>,
	sort: Sort,
	texts: &[(&str, &str)],
) -> Vec<String> {
	let source: Arc<dyn NoteReader> = Arc::new(MapSource {
		texts: texts
			.iter()
			.map(|(name, text)| ((*name).to_string(), text.to_string()))
			.collect(),
	});
	let request = SearchRequest {
		query,
		sort,
		folder_paths: vec![ROOT_FOLDER.to_string()],
		pinned: HashSet::new(),
		match_case: false,
		unindexed,
	};
	let session = engine.search(request, source).unwrap();

	session
		.step(50)
		.unwrap()
		.matches
		.into_iter()
		.map(|note| note.filename)
		.collect()
}

fn text_node(value: &str) -> Node {
	Node::Text {
		value: value.to_string(),
		phrase: false,
	}
}

#[test]
fn finds_a_note_the_index_does_not_know_yet() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

	engine
		.write(ROOT_FOLDER, vec![indexed_note("known.md", 1)])
		.unwrap();

	let found = run_with(
		&engine,
		text_node("fresh"),
		vec![unindexed_note("late.md", "Late", &[])],
		Sort::NameAsc,
		&[("late.md", "a fresh note"), ("known.md", "hello")],
	);

	assert_eq!(found, ["late.md"]);
}

#[test]
fn prefers_the_metadata_of_the_unindexed_copy_and_never_lists_a_note_twice() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

	engine
		.write(ROOT_FOLDER, vec![indexed_note("same.md", 1)])
		.unwrap();

	let found = run_with(
		&engine,
		Node::Filter {
			name: "tag".to_string(),
			argument: Some(Box::new(text_node("fresh"))),
		},
		vec![unindexed_note("same.md", "Same", &["fresh"])],
		Sort::NameAsc,
		&[("same.md", "hello")],
	);

	assert_eq!(found, ["same.md"]);
}

#[test]
fn places_unindexed_notes_in_the_requested_order() {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

	engine
		.write(
			ROOT_FOLDER,
			vec![indexed_note("beta.md", 1), indexed_note("delta.md", 2)],
		)
		.unwrap();

	let texts = [
		("alpha.md", "hello"),
		("beta.md", "hello"),
		("charlie.md", "hello"),
		("delta.md", "hello"),
	];
	let extra = || {
		vec![
			unindexed_note("alpha.md", "alpha", &[]),
			unindexed_note("charlie.md", "charlie", &[]),
		]
	};

	assert_eq!(
		run_with(&engine, text_node("hello"), extra(), Sort::NameAsc, &texts),
		["alpha.md", "beta.md", "charlie.md", "delta.md"]
	);
	assert_eq!(
		run_with(&engine, text_node("hello"), extra(), Sort::NameDesc, &texts),
		["delta.md", "charlie.md", "beta.md", "alpha.md"]
	);
}
