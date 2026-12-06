use engine::merge::{NoteParts, merge_note, merge_text};
use engine::names::title_taken;

fn parts(body: &str) -> NoteParts {
	NoteParts {
		body: body.to_string(),
		tags: vec!["a".to_string()],
		properties_json: "{\"x\":1}".to_string(),
		raw_frontmatter: None,
		invalid_frontmatter: None,
	}
}

const BASE: &str = "first line\nsecond line\nthird line";

#[test]
fn takes_the_external_text_when_the_draft_did_not_change_it() {
	let theirs = "first line\nsecond line\nthird line changed";
	let merged = merge_text(BASE, BASE, theirs);

	assert_eq!(merged.text, theirs);
	assert!(!merged.lost);
}

#[test]
fn keeps_the_draft_when_the_disk_did_not_change_it() {
	let mine = "first line\nsecond line edited\nthird line";

	assert_eq!(merge_text(BASE, mine, BASE).text, mine);
}

#[test]
fn combines_edits_made_in_different_lines() {
	let mine = "first line edited\nsecond line\nthird line";
	let theirs = "first line\nsecond line\nthird line edited";
	let merged = merge_text(BASE, mine, theirs);

	assert_eq!(
		merged.text,
		"first line edited\nsecond line\nthird line edited"
	);
	assert!(!merged.lost);
}

#[test]
fn combines_an_insertion_and_a_removal() {
	let mine = "intro\nfirst line\nsecond line\nthird line";
	let theirs = "first line\nthird line";
	let merged = merge_text(BASE, mine, theirs);

	assert_eq!(merged.text, "intro\nfirst line\nthird line");
	assert!(!merged.lost);
}

#[test]
fn keeps_the_draft_and_flags_the_loss_when_the_same_line_changed() {
	let mine = "first line\nsecond mine\nthird line";
	let theirs = "first line\nsecond theirs\nthird line";
	let merged = merge_text(BASE, mine, theirs);

	assert_eq!(merged.text, mine);
	assert!(merged.lost);
}

#[test]
fn accepts_the_same_change_made_on_both_sides() {
	let both = "first line\nsecond line\nthird line edited";
	let merged = merge_text(BASE, both, both);

	assert_eq!(merged.text, both);
	assert!(!merged.lost);
}

#[test]
fn picks_each_field_from_the_side_that_changed_it() {
	let base = parts(BASE);
	let mut mine = parts(BASE);
	let mut theirs = parts(BASE);

	mine.tags = vec!["a".to_string(), "b".to_string()];
	theirs.properties_json = "{\"x\":2}".to_string();

	let merged = merge_note(&base, &mine, &theirs);

	assert_eq!(merged.parts.tags, mine.tags);
	assert_eq!(merged.parts.properties_json, theirs.properties_json);
	assert!(!merged.lost_text);
}

#[test]
fn prefers_the_draft_field_when_both_changed_it() {
	let base = parts(BASE);
	let mut mine = parts(BASE);
	let mut theirs = parts(BASE);

	mine.tags = vec!["mine".to_string()];
	theirs.tags = vec!["theirs".to_string()];

	assert_eq!(merge_note(&base, &mine, &theirs).parts.tags, mine.tags);
}

#[test]
fn a_title_is_taken_when_another_note_has_the_same_file_name() {
	let existing = vec!["Plan.md".to_string(), "Ideas.md".to_string()];

	assert!(title_taken(&existing, "plan", None));
	assert!(!title_taken(&existing, "Roadmap", None));
}

#[test]
fn a_note_does_not_clash_with_its_own_file_name() {
	let existing = vec!["Plan.md".to_string()];

	assert!(!title_taken(&existing, "Plan", Some("Plan.md")));
}
