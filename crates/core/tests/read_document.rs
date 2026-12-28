use engine::syntax::{BlockOptions, ReadDocument, WindowFootnote};

const PER_PARAGRAPH: BlockOptions = BlockOptions {
	target_bytes: 1,
	max_bytes: 4096,
};

const NOTE: &str = "See [One][Ref  A] and a note[^n].\n\nPlain text.\n\n[ref a]: https://one.test\n[other]: https://two.test\n\n[^n]: The note.\n";

fn open(text: &str) -> ReadDocument {
	ReadDocument::open(text.to_string(), PER_PARAGRAPH)
}

#[test]
fn hoists_only_the_definitions_a_window_refers_to() {
	assert_eq!(
		open(NOTE).window(0).unwrap().text,
		"See [One][Ref  A] and a note[^n].\n\n[ref a]: https://one.test\n\n[^n]: The note."
	);
}

#[test]
fn returns_a_window_without_references_as_written() {
	assert_eq!(open(NOTE).window(1).unwrap().text, "Plain text.\n\n");
}

#[test]
fn builds_the_footnote_footer_after_the_last_block() {
	let document = open(NOTE);
	let footer = document.columns().blocks.first_lines.len();

	assert_eq!(
		document.window(footer).unwrap().text,
		"[^n]\n\n[^n]: The note."
	);
}

#[test]
fn has_no_window_past_the_footer() {
	assert_eq!(open("text").window(2), None);
}

#[test]
fn reports_block_offsets_in_utf16_units() {
	let columns = open("a😀\n\nb\n").columns();

	assert_eq!(columns.blocks.spans.lengths, vec![5, 2]);
}

const HEADED: &str =
	"# Intro\n## Set  up\n## Set up\n\nText[^a].\n\n# Usage\nMore[^a].\n\n[^a]: A\n";

#[test]
fn seeds_a_window_with_the_footnotes_used_before_it() {
	let window = open(HEADED).window(2).unwrap();

	assert_eq!(
		window.footnotes,
		vec![WindowFootnote {
			index: 0,
			label: "a".to_string(),
			before: 1,
		}]
	);
}

#[test]
fn finds_the_block_of_the_first_reference_to_a_footnote() {
	let document = open(HEADED);

	assert_eq!(document.footnote_block(1), Some(1));
	assert_eq!(document.footnote_block(0), None);
	assert_eq!(document.footnote_block(2), None);
}

#[test]
fn finds_a_heading_by_name_ignoring_case_and_spacing() {
	let location = open(HEADED).heading(Some("  USAGE "), None).unwrap();

	assert_eq!(location.text, "Usage");
	assert_eq!(location.block, 2);
}

#[test]
fn counts_the_earlier_headings_of_the_same_block() {
	let location = open(HEADED).heading(None, Some(2)).unwrap();

	assert_eq!(location.index_in_block, 2);
	assert_eq!(location.occurrence, 1);
}

#[test]
fn has_no_location_for_an_unknown_heading() {
	let document = open(HEADED);

	assert_eq!(document.heading(Some("Missing"), None), None);
	assert_eq!(document.heading(None, Some(9)), None);
	assert_eq!(document.heading(None, None), None);
}
