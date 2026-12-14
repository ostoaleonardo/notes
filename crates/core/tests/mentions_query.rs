use engine::engine::Engine;
use engine::links::{LinkNote, link_mentions};
use engine::model::NoteInput;
use engine::source::RootReader;
use std::fs;
use tempfile::TempDir;

struct Vault {
	directory: TempDir,
	engine: Engine,
}

fn vault(notes: &[(&str, &str, &str)]) -> Vault {
	let directory = TempDir::new().unwrap();
	let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

	for (folder, filename, text) in notes {
		let folder_dir = directory.path().join("vault").join(folder);
		fs::create_dir_all(&folder_dir).unwrap();
		fs::write(folder_dir.join(filename), text).unwrap();

		engine
			.write(
				folder,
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
	fn mentions(&self, target: &str, overlay: &[LinkNote]) -> Vec<String> {
		let reader = RootReader::new(self.directory.path().join("vault"));
		let mut found = self.engine.mentions(target, overlay, &reader).unwrap();
		found.sort();
		found
	}
}

fn target() -> LinkNote {
	LinkNote {
		path: "Target.md".into(),
		title: "Project Alpha".into(),
		aliases: vec!["Alpha".into()],
	}
}

const TARGET_NOTE: &str = "---\naliases: [Alpha]\n---\nbody";

#[test]
fn finds_plain_mentions_of_title_and_alias() {
	let vault = vault(&[
		("", "Project Alpha.md", TARGET_NOTE),
		("", "Title.md", "Working on project alpha today"),
		("", "Alias.md", "Alpha is late"),
		("", "Other.md", "nothing here"),
	]);

	assert_eq!(
		vault.mentions("Project Alpha.md", &[]),
		["Alias.md", "Title.md"]
	);
}

#[test]
fn skips_links_code_tags_and_partial_words() {
	let vault = vault(&[
		("", "Project Alpha.md", TARGET_NOTE),
		(
			"",
			"Linked.md",
			"See [[Project Alpha]] and Project Alpha again",
		),
		("", "Piped.md", "[[Other|Alpha]] and [Alpha](https://x.dev)"),
		("", "Code.md", "Run `Alpha` now\n\n```\nProject Alpha\n```"),
		("", "Tag.md", "Filed under #Alpha"),
		("", "Partial.md", "Alphabet and Alphas"),
	]);

	assert!(vault.mentions("Project Alpha.md", &[]).is_empty());
}

#[test]
fn matches_accented_names_at_word_boundaries() {
	let vault = vault(&[
		("", "Canción.md", "body"),
		("", "A.md", "La canción favorita"),
		("", "B.md", "Canciones"),
	]);

	assert_eq!(vault.mentions("Canción.md", &[]), ["A.md"]);
}

#[test]
fn reads_unindexed_notes_listed_in_the_overlay() {
	let vault = vault(&[("", "Project Alpha.md", TARGET_NOTE)]);
	let root = vault.directory.path().join("vault");
	fs::write(root.join("Fresh.md"), "about Project Alpha").unwrap();
	let fresh = LinkNote {
		path: "Fresh.md".into(),
		title: "Fresh".into(),
		aliases: vec![],
	};

	assert_eq!(vault.mentions("Project Alpha.md", &[fresh]), ["Fresh.md"]);
}

#[test]
fn links_mentions_keeping_the_original_text_as_alias() {
	assert_eq!(
		link_mentions("About Project Alpha.", &target()),
		"About [[Project Alpha]]."
	);
	assert_eq!(
		link_mentions("About project alpha and Alpha.", &target()),
		"About [[Project Alpha|project alpha]] and [[Project Alpha|Alpha]]."
	);
}

#[test]
fn leaves_existing_links_and_code_untouched_when_linking() {
	assert_eq!(
		link_mentions("[[Project Alpha]] `Alpha` Alpha", &target()),
		"[[Project Alpha]] `Alpha` [[Project Alpha|Alpha]]"
	);
}
