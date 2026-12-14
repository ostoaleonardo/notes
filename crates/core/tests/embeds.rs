use engine::embeds::extract_source;
use engine::engine::Engine;
use engine::model::NoteInput;
use engine::source::RootReader;
use std::fs;
use tempfile::TempDir;

mod section {
	use super::*;

	const TEXT: &str = "# One\n\na\n\n## Sub\n\nb\n\n# Two\n\nc";

	#[test]
	fn returns_the_heading_through_the_next_heading_of_the_same_level() {
		assert_eq!(
			extract_source(TEXT, "One").as_deref(),
			Some("# One\n\na\n\n## Sub\n\nb")
		);
	}

	#[test]
	fn returns_the_last_section_through_the_end_of_the_text() {
		assert_eq!(extract_source(TEXT, "Two").as_deref(), Some("# Two\n\nc"));
	}

	#[test]
	fn matches_headings_ignoring_case_and_repeated_spaces() {
		assert_eq!(
			extract_source("# Two   Words\nbody", "two words").as_deref(),
			Some("# Two   Words\nbody")
		);
	}

	#[test]
	fn returns_nothing_when_the_heading_does_not_exist() {
		assert_eq!(extract_source(TEXT, "Three"), None);
	}

	#[test]
	fn ignores_headings_inside_code_blocks() {
		assert_eq!(extract_source("```\n# One\n```", "One"), None);
	}

	#[test]
	fn normalizes_windows_line_endings() {
		let crlf = "# One\r\nbody one\r\n## Two\r\nbody two\r\n# Three\r\nbody three";

		assert_eq!(
			extract_source(crlf, "Two").as_deref(),
			Some("## Two\nbody two")
		);
	}

	#[test]
	fn returns_the_whole_text_without_an_anchor() {
		assert_eq!(extract_source(TEXT, "").as_deref(), Some(TEXT));
	}
}

mod block {
	use super::*;

	const DOCUMENT: &str = concat!(
		"# Title\nPara one\nline two ^p1\n\n",
		"- item a ^la\n  - child\n- item b\n\n",
		"```js\nconst a = 1 ^not-a-block\n```\nAfter code\n\n",
		"Standalone target\n^st\n\n",
		"## Sub\ntext ^h\n\nLast ^end\n"
	);

	fn block(id: &str) -> Option<String> {
		extract_source(DOCUMENT, &format!("^{id}"))
	}

	#[test]
	fn finds_a_paragraph_that_ends_with_an_id() {
		assert_eq!(block("p1").as_deref(), Some("Para one\nline two"));
	}

	#[test]
	fn includes_the_children_of_a_list_item() {
		assert_eq!(block("la").as_deref(), Some("- item a\n  - child"));
	}

	#[test]
	fn points_a_standalone_id_at_the_lines_before_it() {
		assert_eq!(block("st").as_deref(), Some("Standalone target"));
	}

	#[test]
	fn ignores_ids_inside_code_blocks() {
		assert_eq!(block("not-a-block"), None);
	}

	#[test]
	fn returns_nothing_for_an_unknown_id() {
		assert_eq!(block("zzz"), None);
	}

	#[test]
	fn reads_the_last_line_of_the_document() {
		assert_eq!(block("end").as_deref(), Some("Last"));
	}

	#[test]
	fn splits_blocks_at_headings() {
		assert_eq!(block("h").as_deref(), Some("text"));
	}
}

struct Vault {
	directory: TempDir,
	engine: Engine,
}

fn vault(notes: &[(&str, &str)]) -> Vault {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();
	let root = directory.path().join("vault");
	fs::create_dir_all(&root).unwrap();

	for (filename, text) in notes {
		fs::write(root.join(filename), text).unwrap();

		engine
			.write(
				"",
				vec![NoteInput {
					filename: filename.to_string(),
					modified: 1,
					size: text.len() as i64,
					text: text.to_string(),
					created: None,
				}],
			)
			.unwrap();
	}

	Vault { directory, engine }
}

impl Vault {
	fn reader(&self) -> RootReader {
		RootReader::new(self.directory.path().join("vault"))
	}

	fn collect(&self, self_path: &str, text: &str) -> Vec<(String, String)> {
		self.engine
			.collect_embeds(&[], Some(self_path), text, &self.reader())
			.unwrap()
			.into_iter()
			.map(|source| (source.target, source.text))
			.collect()
	}
}

mod collect {
	use super::*;

	#[test]
	fn reads_the_note_and_the_section_an_embed_points_at() {
		let vault = vault(&[
			("Main.md", "![[Other#Part]]"),
			("Other.md", "# Part\nbody\n# Rest\nmore"),
		]);

		assert_eq!(
			vault.collect("Main.md", "![[Other#Part]]"),
			[("Other#Part".to_string(), "# Part\nbody".to_string())]
		);
	}

	#[test]
	fn follows_embeds_nested_inside_the_embedded_notes() {
		let vault = vault(&[
			("Main.md", "x"),
			("A.md", "A text ![[B]]"),
			("B.md", "B text"),
		]);

		let targets: Vec<String> = vault
			.collect("Main.md", "![[A]]")
			.into_iter()
			.map(|(target, _)| target)
			.collect();

		assert_eq!(targets, ["A", "B"]);
	}

	#[test]
	fn stops_after_the_maximum_depth() {
		let vault = vault(&[
			("Main.md", "x"),
			("A.md", "![[B]]"),
			("B.md", "![[C]]"),
			("C.md", "end"),
		]);

		let targets: Vec<String> = vault
			.collect("Main.md", "![[A]]")
			.into_iter()
			.map(|(target, _)| target)
			.collect();

		assert_eq!(targets, ["A", "B"]);
	}

	#[test]
	fn skips_media_files_missing_notes_and_the_note_itself() {
		let vault = vault(&[("Main.md", "x")]);

		assert!(
			vault
				.collect(
					"Main.md",
					"![[photo.png]] ![[Ghost]] ![[Main]] ![[doc.pdf#page=2]]"
				)
				.is_empty()
		);
	}

	#[test]
	fn ignores_embeds_inside_code() {
		let vault = vault(&[("Main.md", "x"), ("A.md", "a")]);

		assert!(
			vault
				.collect("Main.md", "`![[A]]`\n```\n![[A]]\n```")
				.is_empty()
		);
	}

	#[test]
	fn drops_embeds_whose_anchor_is_not_found() {
		let vault = vault(&[("Main.md", "x"), ("A.md", "# Only\ntext")]);

		assert!(vault.collect("Main.md", "![[A#Missing]]").is_empty());
	}
}

mod sources {
	use super::*;

	#[test]
	fn answers_each_target_in_order_with_nothing_for_unresolved_ones() {
		let vault = vault(&[("Main.md", "x"), ("A.md", "---\ntags: [x]\n---\nbody")]);

		let found = vault
			.engine
			.embed_sources(
				&[],
				Some("Main.md"),
				&["Ghost".to_string(), "A".to_string()],
				&vault.reader(),
			)
			.unwrap();

		assert!(found[0].is_none());
		let source = found[1].as_ref().unwrap();
		assert_eq!(source.path, "A.md");
		assert_eq!(source.title, "A");
		assert_eq!(source.text, "body");
	}
}
