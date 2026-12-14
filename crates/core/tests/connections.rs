use engine::collation::SortKeys;
use engine::connections::{
	AttachmentFile, Caption, Entity, Graph, Kind, NoteRecord, Pending, Relation, section,
};

fn note(path: &str, title: &str, folder: &str, links: &[&str], tags: &[&str]) -> NoteRecord {
	NoteRecord {
		path: path.to_string(),
		filename: format!("{title}.md"),
		title: title.to_string(),
		folder: folder.to_string(),
		aliases: Vec::new(),
		tags: tags.iter().map(|tag| tag.to_string()).collect(),
		links: links.iter().map(|link| link.to_string()).collect(),
	}
}

fn file(id: &str, filename: &str, folder: &str) -> AttachmentFile {
	AttachmentFile {
		id: id.to_string(),
		filename: filename.to_string(),
		folder: folder.to_string(),
	}
}

fn keys() -> SortKeys {
	SortKeys::new("en").expect("collator")
}

fn graph() -> Graph {
	let notes = vec![
		note(
			"r/Index.md",
			"Index",
			"",
			&["Alpha", "Ghost", "photo.png"],
			&["work", "ideas"],
		),
		note("r/Alpha.md", "Alpha", "", &["Index"], &["work"]),
		note("p/Beta.md", "Beta", "Projects", &[], &[]),
		note(
			"d/Gamma.md",
			"Gamma",
			"Projects/Deep",
			&["Alpha", "spec.pdf"],
			&["ideas"],
		),
		note("r/Lonely.md", "Lonely", "", &[], &[]),
	];
	let files = vec![
		file("file:photo", "photo.png", "attachments"),
		file("file:spec", "spec.pdf", "Projects"),
	];

	Graph::build(&notes, &files, "Repository", &keys())
}

fn entity(kind: Kind, id: &str) -> Entity {
	Entity::new(kind, id)
}

fn ids(graph: &Graph, target: &Entity, key: &str) -> Vec<String> {
	graph
		.relations(target, &keys())
		.into_iter()
		.find(|found| found.key == key)
		.map(|found| found.cards.into_iter().map(|card| card.entity.id).collect())
		.unwrap_or_default()
}

fn card_ids(cards: Vec<engine::connections::Card>) -> Vec<String> {
	cards.into_iter().map(|card| card.entity.id).collect()
}

#[test]
fn lists_links_backlinks_tags_and_files_of_a_note() {
	let graph = graph();
	let index = entity(Kind::Note, "r/Index.md");

	assert_eq!(
		ids(&graph, &index, section::LINKS_OUT),
		["r/Alpha.md", "missing:ghost"]
	);
	assert_eq!(ids(&graph, &index, section::LINKS_IN), ["r/Alpha.md"]);
	assert_eq!(ids(&graph, &index, section::TAGS), ["work", "ideas"]);
	assert_eq!(ids(&graph, &index, section::FILES), ["file:photo"]);
}

#[test]
fn omits_empty_sections() {
	let graph = graph();

	assert!(
		graph
			.relations(&entity(Kind::Note, "r/Lonely.md"), &keys())
			.is_empty()
	);
}

#[test]
fn lists_the_notes_that_share_a_tag_with_related_tags_and_files() {
	let graph = graph();
	let tag = entity(Kind::Tag, "ideas");

	assert_eq!(
		ids(&graph, &tag, section::NOTES),
		["d/Gamma.md", "r/Index.md"]
	);
	assert_eq!(ids(&graph, &tag, section::RELATED_TAGS), ["work"]);
	assert_eq!(
		ids(&graph, &tag, section::FILES),
		["file:photo", "file:spec"]
	);
}

#[test]
fn lists_the_notes_that_use_a_file() {
	let graph = graph();

	assert_eq!(
		ids(&graph, &entity(Kind::File, "file:photo"), section::NOTES),
		["r/Index.md"]
	);
	assert_eq!(
		ids(&graph, &entity(Kind::File, "file:spec"), section::NOTES),
		["d/Gamma.md"]
	);
}

#[test]
fn lists_the_notes_that_link_to_an_unresolved_target() {
	let graph = graph();

	assert_eq!(
		ids(
			&graph,
			&entity(Kind::Missing, "missing:ghost"),
			section::LINKS_IN
		),
		["r/Index.md"]
	);
}

#[test]
fn lists_subfolders_notes_and_files_of_a_folder() {
	let graph = graph();
	let folder = entity(Kind::Folder, "Projects");

	assert_eq!(ids(&graph, &folder, section::FOLDERS), ["Projects/Deep"]);
	assert_eq!(ids(&graph, &folder, section::NOTES), ["p/Beta.md"]);
	assert_eq!(ids(&graph, &folder, section::FILES), ["file:spec"]);
}

#[test]
fn lists_top_level_folders_and_the_most_used_tags_of_the_repository() {
	let graph = graph();
	let root = graph.root();

	assert_eq!(
		ids(&graph, &root, section::FOLDERS),
		["attachments", "Projects"]
	);
	assert_eq!(ids(&graph, &root, section::TAGS), ["ideas", "work"]);
}

#[test]
fn describes_every_entity_with_a_title_and_a_caption() {
	let graph = graph();

	let root = graph.card(&graph.root());
	assert_eq!(root.title, "Repository");
	assert_eq!(root.caption, Caption::Notes(5));

	let alpha = graph.card(&entity(Kind::Note, "r/Alpha.md"));
	assert_eq!(alpha.title, "Alpha");
	assert_eq!(alpha.caption, Caption::Text("Repository".to_string()));

	let gamma = graph.card(&entity(Kind::Note, "d/Gamma.md"));
	assert_eq!(gamma.caption, Caption::Text("Projects/Deep".to_string()));

	let spec = graph.card(&entity(Kind::File, "file:spec"));
	assert_eq!(spec.title, "spec.pdf");
	assert_eq!(spec.caption, Caption::Text("Projects".to_string()));

	let deep = graph.card(&entity(Kind::Folder, "Projects/Deep"));
	assert_eq!(deep.title, "Deep");
	assert_eq!(deep.caption, Caption::Notes(1));

	let projects = graph.card(&entity(Kind::Folder, "Projects"));
	assert_eq!(projects.caption, Caption::Notes(2));

	let ghost = graph.card(&entity(Kind::Missing, "missing:ghost"));
	assert_eq!(ghost.title, "Ghost");
	assert_eq!(ghost.caption, Caption::Missing);

	let work = graph.card(&entity(Kind::Tag, "work"));
	assert_eq!(work.title, "work");
	assert_eq!(work.caption, Caption::Notes(2));
}

#[test]
fn drops_entities_that_no_longer_exist() {
	let graph = graph();
	let asked = vec![
		entity(Kind::Note, "r/Alpha.md"),
		entity(Kind::Note, "gone"),
		entity(Kind::Folder, "Projects/Deep"),
		entity(Kind::Folder, "Nowhere"),
		entity(Kind::Tag, "nothing"),
	];

	assert_eq!(
		card_ids(graph.cards(&asked)),
		["r/Alpha.md", "Projects/Deep"]
	);
}

#[test]
fn lists_origin_options_by_type() {
	let graph = graph();
	let keys = keys();

	assert_eq!(
		card_ids(graph.origin_options(Kind::Folder, &keys)),
		["attachments", "Projects/Deep", "Projects"]
	);
	assert_eq!(
		card_ids(graph.origin_options(Kind::Note, &keys)),
		[
			"r/Alpha.md",
			"p/Beta.md",
			"d/Gamma.md",
			"r/Index.md",
			"r/Lonely.md"
		]
	);
	assert_eq!(
		card_ids(graph.origin_options(Kind::Tag, &keys)),
		["ideas", "work"]
	);
	assert_eq!(
		card_ids(graph.origin_options(Kind::File, &keys)),
		["file:photo", "file:spec"]
	);
}

#[test]
fn summarizes_connections() {
	let graph = graph();
	let summary = graph.summary();

	assert_eq!(summary.total, 5);
	assert_eq!(summary.connected, 3);
	assert_eq!(summary.percent, 60);
	assert_eq!(summary.broken_notes, 1);
	assert_eq!(summary.orphans, 2);
	assert_eq!(summary.unresolved, 1);
}

#[test]
fn lists_orphans_and_unresolved_targets_sorted_by_title() {
	let graph = graph();
	let keys = keys();

	let orphans: Vec<String> = graph
		.pending(Pending::Orphans, &keys)
		.into_iter()
		.map(|card| card.title)
		.collect();
	let unresolved: Vec<String> = graph
		.pending(Pending::Unresolved, &keys)
		.into_iter()
		.map(|card| card.title)
		.collect();

	assert_eq!(orphans, ["Beta", "Lonely"]);
	assert_eq!(unresolved, ["Ghost"]);
}

#[test]
fn reports_a_full_score_for_an_empty_repository() {
	let graph = Graph::build(&[], &[], "Repository", &keys());

	assert_eq!(graph.summary().percent, 100);
}

#[test]
fn orders_the_satellites_of_a_note_with_their_relation() {
	let graph = graph();
	let satellites = graph.satellites(&entity(Kind::Note, "r/Index.md"), &keys());
	let found: Vec<(String, Option<Relation>)> = satellites
		.into_iter()
		.map(|item| (item.card.entity.id, item.relation))
		.collect();

	assert_eq!(
		found,
		[
			("r/Alpha.md".to_string(), Some(Relation::Both)),
			("missing:ghost".to_string(), Some(Relation::Out)),
		]
	);
}

#[test]
fn lists_folders_before_notes_and_files_as_the_satellites_of_a_folder() {
	let graph = graph();
	let keys = keys();

	let root: Vec<String> = graph
		.satellites(&graph.root(), &keys)
		.into_iter()
		.map(|item| item.card.entity.id)
		.collect();
	let projects: Vec<String> = graph
		.satellites(&entity(Kind::Folder, "Projects"), &keys)
		.into_iter()
		.map(|item| item.card.entity.id)
		.collect();

	assert_eq!(
		root,
		[
			"attachments",
			"Projects",
			"r/Alpha.md",
			"r/Index.md",
			"r/Lonely.md"
		]
	);
	assert_eq!(projects, ["Projects/Deep", "p/Beta.md", "file:spec"]);
}

#[test]
fn returns_only_the_requested_page_of_satellites_with_the_total() {
	let graph = graph();
	let root = graph.root();

	let first = graph.satellite_page(&root, &keys(), 0, 2);
	let last = graph.satellite_page(&root, &keys(), 9, 2);

	assert_eq!(first.total, 5);
	assert_eq!(first.page, 0);
	assert_eq!(
		first
			.items
			.iter()
			.map(|item| item.card.entity.id.as_str())
			.collect::<Vec<_>>(),
		["attachments", "Projects"]
	);
	assert_eq!(last.page, 2);
	assert_eq!(
		last.items
			.iter()
			.map(|item| item.card.entity.id.as_str())
			.collect::<Vec<_>>(),
		["r/Lonely.md"]
	);
}

#[test]
fn lists_the_notes_of_a_tag_or_file_as_satellites() {
	let graph = graph();
	let satellites = graph.satellites(&entity(Kind::Tag, "work"), &keys());
	let found: Vec<String> = satellites
		.into_iter()
		.map(|item| item.card.entity.id)
		.collect();

	assert_eq!(found, ["r/Alpha.md", "r/Index.md"]);
}

#[test]
fn resolves_aliases_anchors_and_ignores_self_links() {
	let mut records = vec![
		note(
			"A.md",
			"A",
			"",
			&["A", "B#section", "#local", "Nowhere#x"],
			&[],
		),
		note("B.md", "B", "", &[], &[]),
	];
	records[1].aliases = vec!["Bee".to_string()];
	records[0].links.push("Bee".to_string());

	let graph = Graph::build(&records, &[], "Repository", &keys());
	let out = ids(&graph, &entity(Kind::Note, "A.md"), section::LINKS_OUT);

	assert_eq!(out, ["B.md", "missing:nowhere"]);
}

mod indexed {
	use super::*;
	use engine::engine::Engine;
	use engine::model::NoteInput;
	use tempfile::TempDir;

	fn input(filename: &str, text: &str) -> NoteInput {
		NoteInput {
			filename: filename.to_string(),
			modified: 1,
			size: text.len() as i64,
			text: text.to_string(),
			created: None,
		}
	}

	fn engine(directory: &TempDir) -> Engine {
		Engine::new(directory.path().join("index.db"), "en").expect("engine")
	}

	fn relation_ids(engine: &Engine, target: &Entity, key: &str) -> Vec<String> {
		engine
			.connection_relations(target)
			.expect("relations")
			.into_iter()
			.find(|found| found.key == key)
			.map(|found| found.cards.into_iter().map(|card| card.entity.id).collect())
			.unwrap_or_default()
	}

	#[test]
	fn builds_the_graph_from_the_index_and_refreshes_after_a_write() {
		let directory = TempDir::new().expect("directory");
		let engine = engine(&directory);

		engine
			.write(
				"",
				vec![
					input(
						"Index.md",
						"---\ntags: [work]\n---\nSee [[Alpha]] and [[Ghost]] #inline",
					),
					input("Alpha.md", "Back to [[Index]]"),
				],
			)
			.expect("write");
		engine.connections_set_context("Repository", Vec::new());

		let index = Entity::new(Kind::Note, "Index.md");

		assert_eq!(
			relation_ids(&engine, &index, section::LINKS_OUT),
			["Alpha.md", "missing:ghost"]
		);
		assert_eq!(relation_ids(&engine, &index, section::TAGS), ["work"]);
		assert_eq!(engine.connection_summary().expect("summary").total, 2);

		engine
			.write("", vec![input("Ghost.md", "Plain")])
			.expect("write");

		assert_eq!(
			relation_ids(&engine, &index, section::LINKS_OUT),
			["Alpha.md", "Ghost.md"]
		);
		assert_eq!(engine.connection_summary().expect("summary").total, 3);
	}

	#[test]
	fn keeps_the_revision_until_the_notes_or_the_context_change() {
		let directory = TempDir::new().expect("directory");
		let engine = engine(&directory);

		let first = engine.connections_set_context("Repository", Vec::new());
		let same = engine.connections_set_context("Repository", Vec::new());

		engine
			.write("", vec![input("Index.md", "Plain")])
			.expect("write");
		let written = engine.connections_set_context("Repository", Vec::new());
		let renamed = engine.connections_set_context("Other", Vec::new());

		assert_eq!(first, same);
		assert!(written > same);
		assert!(renamed > written);
	}

	#[test]
	fn refreshes_after_the_attachment_files_change() {
		let directory = TempDir::new().expect("directory");
		let engine = engine(&directory);

		engine
			.write("", vec![input("Index.md", "![[photo.png]]")])
			.expect("write");
		engine.connections_set_context("Repository", Vec::new());

		let index = Entity::new(Kind::Note, "Index.md");

		assert!(relation_ids(&engine, &index, section::FILES).is_empty());

		engine.connections_set_context("Repository", vec![file("file:photo", "photo.png", "")]);

		assert_eq!(
			relation_ids(&engine, &index, section::FILES),
			["file:photo"]
		);
	}
}
