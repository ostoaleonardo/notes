use engine::connections::{Entity, Kind};
use engine::engine::Engine;
use engine::model::NoteInput;
use std::time::Instant;
use tempfile::TempDir;

const NOTES: usize = 20_000;
const LINKS_PER_NOTE: usize = 12;

#[test]
#[ignore]
fn times_the_connection_queries_over_twenty_thousand_notes() {
	let directory = TempDir::new().expect("directory");
	let engine = Engine::new(directory.path().join("index.db"), "en").expect("engine");

	let inputs: Vec<NoteInput> = (0..NOTES)
		.map(|number| {
			let links = (1..=LINKS_PER_NOTE)
				.map(|step| format!("[[Stress {}]]", (number * 7 + step * 131) % (NOTES + 500)))
				.collect::<Vec<_>>()
				.join(" ");
			let text = format!("---\ntags: [t{}]\n---\n{links}", number % 50);

			NoteInput {
				filename: format!("Stress {number}.md"),
				modified: 1,
				size: text.len() as i64,
				text,
				created: None,
			}
		})
		.collect();

	engine.write("", inputs).expect("write");
	engine.connections_set_context("Repository", Vec::new());

	let note = Entity::new(Kind::Note, "Stress 42.md");

	let start = Instant::now();
	let relations = engine.connection_relations(&note).expect("relations");
	println!("first query (load + build) {:?}", start.elapsed());

	let start = Instant::now();
	let again = engine.connection_relations(&note).expect("relations");
	println!("cached relations {:?}", start.elapsed());

	let start = Instant::now();
	let summary = engine.connection_summary().expect("summary");
	println!("cached summary {:?} {summary:?}", start.elapsed());

	let start = Instant::now();
	let orphans = engine
		.connection_pending(engine::connections::Pending::Orphans)
		.expect("pending");
	println!("pending orphans {:?} ({})", start.elapsed(), orphans.len());

	let start = Instant::now();
	let options = engine
		.connection_origin_options(Kind::Note)
		.expect("options");
	println!("origin options {:?} ({})", start.elapsed(), options.len());

	assert_eq!(relations.len(), again.len());
}
