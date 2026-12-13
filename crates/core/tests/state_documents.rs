use engine::state::documents::{DailyNotes, Drawer, Pinned, Recents, Searches, StateDocument};
use serde_json::Value;

const CASES: &str = include_str!("fixtures/state-documents.json");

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
