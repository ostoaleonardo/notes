use engine::engine::Engine;
use engine::links::LinkNote;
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
				}],
			)
			.unwrap();
	}

	Vault { directory, engine }
}

impl Vault {
	fn backlinks(&self, target: &str, overlay: &[LinkNote]) -> Vec<String> {
		let reader = RootReader::new(self.directory.path().join("vault"));
		let mut found = self.engine.backlinks(target, overlay, &reader).unwrap();
		found.sort();
		found
	}
}

#[test]
fn finds_notes_linking_by_title_and_alias() {
	let vault = vault(&[
		("", "Target.md", "---\naliases: [Goal]\n---\nbody"),
		("", "ByTitle.md", "see [[Target]]"),
		("", "ByAlias.md", "see [[Goal]]"),
		("", "Other.md", "nothing"),
	]);

	assert_eq!(
		vault.backlinks("Target.md", &[]),
		["ByAlias.md", "ByTitle.md"]
	);
}

#[test]
fn resolves_duplicate_titles_by_folder() {
	let vault = vault(&[
		("a", "Same.md", "x"),
		("b", "Same.md", "x"),
		("", "Link.md", "[[b/Same]]"),
	]);

	assert!(vault.backlinks("a/Same.md", &[]).is_empty());
	assert_eq!(vault.backlinks("b/Same.md", &[]), ["Link.md"]);
}

#[test]
fn ignores_links_inside_frontmatter() {
	let vault = vault(&[
		("", "Target.md", "x"),
		("", "Meta.md", "---\nrelated: \"[[Target]]\"\n---\nbody"),
	]);

	assert!(vault.backlinks("Target.md", &[]).is_empty());
}

#[test]
fn uses_the_overlay_for_notes_the_index_does_not_reflect() {
	let vault = vault(&[("", "Target.md", "x"), ("", "Linker.md", "see [[Renamed]]")]);
	let overlay = [LinkNote {
		path: "Target.md".to_string(),
		title: "Renamed".to_string(),
		aliases: Vec::new(),
	}];

	assert!(vault.backlinks("Target.md", &[]).is_empty());
	assert_eq!(vault.backlinks("Target.md", &overlay), ["Linker.md"]);
}

#[test]
fn reads_overlay_notes_missing_from_the_index() {
	let vault = vault(&[("", "Target.md", "x")]);
	fs::write(
		vault.directory.path().join("vault/Fresh.md"),
		"see [[Target]]",
	)
	.unwrap();
	let overlay = [LinkNote {
		path: "Fresh.md".to_string(),
		title: "Fresh".to_string(),
		aliases: Vec::new(),
	}];

	assert_eq!(vault.backlinks("Target.md", &overlay), ["Fresh.md"]);
}

#[test]
fn finds_markdown_links_to_the_target_path() {
	let vault = vault(&[
		("", "Target.md", "x"),
		("", "Md.md", "[label](wikilink://Target.md)"),
	]);

	assert_eq!(vault.backlinks("Target.md", &[]), ["Md.md"]);
}
