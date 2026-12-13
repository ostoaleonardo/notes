use super::settings::SettingsSchema;
use super::{Appearance, FileRecovery, RepositorySettings};
use crate::state::constants::{
	DEFAULT_DAILY_NOTES_FORMAT, DEFAULT_DRAWER_VIEW, DEFAULT_NOTE_SORT, DEFAULT_TAG_SORT,
	DRAWER_VIEWS, NOTE_SORTS, RECENT_NOTES_LIMIT, RECENT_SEARCHES_LIMIT, TAG_SORTS,
};
use serde_json::{Map, Value, json};

fn settings<S: SettingsSchema>() -> Value {
	Value::Object(
		S::FIELDS
			.iter()
			.map(|field| (field.name.to_string(), field.describe()))
			.collect::<Map<_, _>>(),
	)
}

pub fn schema() -> Value {
	json!({
		Appearance::NAME: settings::<Appearance>(),
		RepositorySettings::NAME: settings::<RepositorySettings>(),
		FileRecovery::NAME: settings::<FileRecovery>(),
		"drawer.json": {
			"sort": { "values": NOTE_SORTS, "default": DEFAULT_NOTE_SORT },
			"tagSort": { "values": TAG_SORTS, "default": DEFAULT_TAG_SORT },
			"view": { "values": DRAWER_VIEWS, "default": DEFAULT_DRAWER_VIEW }
		},
		"daily-notes.json": {
			"folder": { "default": "" },
			"format": { "default": DEFAULT_DAILY_NOTES_FORMAT },
			"template": { "default": "" }
		},
		"limits": {
			"recentNotes": RECENT_NOTES_LIMIT,
			"recentSearches": RECENT_SEARCHES_LIMIT
		}
	})
}
