use engine::engine::Engine;
use engine::headings::{HeadingRename, find_renames, rename_heading_links};
use engine::links::{FolderPathByNote, LinkNote, NoteIndex, outgoing_links};
use tempfile::TempDir;

const TARGET: &str = "target";

fn note(path: &str, title: &str) -> LinkNote {
	LinkNote {
		path: path.to_string(),
		title: title.to_string(),
		aliases: Vec::new(),
	}
}

fn rename_pair() -> Vec<HeadingRename> {
	vec![HeadingRename {
		from: "Old".to_string(),
		to: "New".to_string(),
	}]
}

fn rewrite(content: &str, self_path: &str) -> String {
	let notes = [note(TARGET, "Plan"), note("other", "Other")];
	let index = NoteIndex::new(&notes);

	rename_heading_links(
		content,
		TARGET,
		&rename_pair(),
		&index,
		&FolderPathByNote::new(),
		self_path,
	)
}

mod renames {
	use super::*;

	#[test]
	fn pairs_headings_by_position_when_the_structure_is_unchanged() {
		assert_eq!(
			find_renames("# A\n## B\n", "# A\n## C\n"),
			vec![HeadingRename {
				from: "B".to_string(),
				to: "C".to_string()
			}]
		);
	}

	#[test]
	fn returns_nothing_when_a_heading_was_added_or_removed() {
		assert!(find_renames("# A\n", "# A\n## B\n").is_empty());
		assert!(find_renames("# A\n## B\n", "# A\n").is_empty());
	}

	#[test]
	fn returns_nothing_when_only_the_level_changed() {
		assert!(find_renames("# A\n", "## A\n").is_empty());
	}

	#[test]
	fn ignores_headings_inside_code_blocks() {
		assert!(find_renames("```\n# A\n```\n", "```\n# B\n```\n").is_empty());
	}
}

mod links {
	use super::*;

	#[test]
	fn rewrites_links_to_the_renamed_heading_of_the_target_note() {
		assert_eq!(rewrite("See [[Plan#Old]] now", "x"), "See [[Plan#New]] now");
	}

	#[test]
	fn keeps_the_alias() {
		assert_eq!(
			rewrite("[[Plan#old|the old one]]", "x"),
			"[[Plan#New|the old one]]"
		);
	}

	#[test]
	fn leaves_links_to_other_headings_blocks_and_notes_untouched() {
		let content = "[[Plan#Other]] [[Plan#^old]] [[Other#Old]] [[Plan]]";

		assert_eq!(rewrite(content, "x"), content);
	}

	#[test]
	fn leaves_links_inside_code_untouched() {
		assert_eq!(rewrite("`[[Plan#Old]]`", "x"), "`[[Plan#Old]]`");
	}

	#[test]
	fn renames_same_note_links_when_the_body_is_the_target() {
		assert_eq!(
			rewrite("[[#Old]] and ![[#old|alias]]", TARGET),
			"[[#New]] and ![[#New|alias]]"
		);
	}

	#[test]
	fn keeps_the_escaped_pipe_of_links_inside_tables() {
		assert_eq!(
			rewrite("| [[Plan#Old\\|alias]] |", "other"),
			"| [[Plan#New\\|alias]] |"
		);
	}

	#[test]
	fn leaves_same_note_links_to_other_headings_and_blocks_untouched() {
		let content = "[[#Other]] [[#^old]]";

		assert_eq!(rewrite(content, TARGET), content);
	}

	#[test]
	fn leaves_same_note_links_of_another_note_untouched() {
		assert_eq!(rewrite("[[#Old]]", "other"), "[[#Old]]");
	}
}

mod outgoing {
	use super::*;

	fn links(content: &str) -> Vec<(String, Option<String>, String)> {
		let notes = [note("self", "Self"), note("a", "Alpha"), note("b", "Beta")];
		let index = NoteIndex::new(&notes);

		outgoing_links(content, "self", &index, &FolderPathByNote::new())
			.into_iter()
			.map(|link| (link.key, link.path, link.title))
			.collect()
	}

	#[test]
	fn lists_linked_notes_once_in_order_of_appearance() {
		let found = links("[[Beta]] then [[Alpha]] and [[Beta#Part|again]] plus ![[Alpha]]");

		assert_eq!(
			found,
			vec![
				("b".into(), Some("b".into()), "Beta".into()),
				("a".into(), Some("a".into()), "Alpha".into()),
			]
		);
	}

	#[test]
	fn lists_links_to_missing_notes_without_a_path() {
		assert_eq!(
			links("[[Ghost]] [[ghost]]"),
			vec![("missing:ghost".into(), None, "Ghost".into())]
		);
	}

	#[test]
	fn skips_links_to_the_same_note_attachments_and_code() {
		assert!(links("[[#Heading]] [[Self]] [[manual.pdf]] `[[Alpha]]`").is_empty());
	}

	#[test]
	fn returns_nothing_for_empty_content() {
		assert!(links("").is_empty());
	}
}

mod plan {
	use super::*;

	fn engine() -> (TempDir, Engine) {
		let directory = TempDir::new().unwrap();
		let engine = Engine::new(directory.path().join("index.db"), "en").unwrap();

		(directory, engine)
	}

	#[test]
	fn rewrites_self_links_when_a_heading_of_the_saved_note_was_renamed() {
		let (_directory, engine) = engine();

		let plan = engine
			.plan_heading_renames(
				"# Plan\n## Old\n[[#Old]]\n",
				"# Plan\n## New\n[[#Old]]\n",
				TARGET,
				&[note(TARGET, "Plan")],
			)
			.unwrap();

		assert_eq!(plan.renames, rename_pair());
		assert_eq!(
			plan.rewritten.as_deref(),
			Some("# Plan\n## New\n[[#New]]\n")
		);
	}

	#[test]
	fn returns_no_rewrite_when_no_heading_was_renamed() {
		let (_directory, engine) = engine();

		let plan = engine
			.plan_heading_renames("# Plan\n", "# Plan\nmore\n", TARGET, &[])
			.unwrap();

		assert!(plan.renames.is_empty());
		assert_eq!(plan.rewritten, None);
	}

	#[test]
	fn returns_no_rewrite_when_nothing_links_to_the_renamed_heading() {
		let (_directory, engine) = engine();

		let plan = engine
			.plan_heading_renames("## Old\n", "## New\n", TARGET, &[note(TARGET, "Plan")])
			.unwrap();

		assert_eq!(plan.renames.len(), 1);
		assert_eq!(plan.rewritten, None);
	}

	#[test]
	fn resolves_each_body_against_its_own_path() {
		let (_directory, engine) = engine();
		let overlay = [note(TARGET, "Plan"), note("other", "Other")];

		let rewritten = engine
			.rename_heading_links_in_bodies(
				TARGET,
				&rename_pair(),
				&["[[Plan#Old]] [[#Old]]".to_string()],
				&["other".to_string()],
				&overlay,
			)
			.unwrap();

		assert_eq!(rewritten, vec!["[[Plan#New]] [[#Old]]".to_string()]);
	}
}
