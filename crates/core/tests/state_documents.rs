use engine::state::documents::{
	DailyNotes, Drawer, Pinned, Recents, Searches, StateDocument, apply, normalize,
};
use serde_json::Value;

const CASES: &str = include_str!("fixtures/state-documents.json");
const ACTIONS: &str = include_str!("fixtures/state-actions.json");

fn check<T: StateDocument>() {
	let cases: Value = serde_json::from_str(CASES).unwrap();
	let cases = cases[T::NAME].as_array().unwrap();

	assert!(!cases.is_empty(), "{}", T::NAME);

	for case in cases {
		let parsed = T::parse(case["input"].clone()).into_value();

		assert_eq!(parsed, case["expected"], "{} {}", T::NAME, case["input"]);
	}
}

#[test]
fn pinned_items_are_read_like_the_app_reads_them() {
	check::<Pinned>();
}

#[test]
fn recent_notes_are_read_like_the_app_reads_them() {
	check::<Recents>();
}

#[test]
fn the_drawer_state_is_read_like_the_app_reads_it() {
	check::<Drawer>();
}

#[test]
fn searches_are_read_like_the_app_reads_them() {
	check::<Searches>();
}

#[test]
fn daily_note_settings_are_read_like_the_app_reads_them() {
	check::<DailyNotes>();
}

#[test]
fn actions_change_the_documents() {
	let cases: Value = serde_json::from_str(ACTIONS).unwrap();

	for case in cases.as_array().unwrap() {
		let file = case["file"].as_str().unwrap();
		let next = apply(
			file,
			&case["document"].to_string(),
			&case["action"].to_string(),
		)
		.unwrap()
		.map_or(Value::Null, |json| serde_json::from_str(&json).unwrap());

		assert_eq!(next, case["expected"], "{}", case["name"]);
	}
}

#[test]
fn unknown_files_actions_and_texts_are_rejected() {
	assert!(normalize("other.json", "{}").is_err());
	assert!(normalize("recents.json", "[").is_err());
	assert!(apply("recents.json", "{}", r#"{"type":"nope"}"#).is_err());
}
