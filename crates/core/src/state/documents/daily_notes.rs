use super::fields::{assign, object, text};
use super::{PathDocument, StateActions, StateDocument};
use crate::state::constants::{
	DAILY_NOTES_FILE, DAILY_NOTES_FOLDER_FIELD, DAILY_NOTES_FORMAT_FIELD,
	DAILY_NOTES_TEMPLATE_FIELD, DEFAULT_DAILY_NOTES_FORMAT,
};
use crate::state::paths::rewrite_text_field;
use serde::Deserialize;
use serde_json::{Map, Value};

pub struct DailyNotes {
	pub folder: String,
	pub format: String,
	pub template: String,
	pub rest: Map<String, Value>,
}

impl StateDocument for DailyNotes {
	const NAME: &'static str = DAILY_NOTES_FILE;

	fn parse(value: Value) -> Self {
		let mut rest = object(value);

		Self {
			folder: text(rest.remove(DAILY_NOTES_FOLDER_FIELD)).unwrap_or_default(),
			format: text(rest.remove(DAILY_NOTES_FORMAT_FIELD))
				.unwrap_or_else(|| DEFAULT_DAILY_NOTES_FORMAT.to_string()),
			template: text(rest.remove(DAILY_NOTES_TEMPLATE_FIELD)).unwrap_or_default(),
			rest,
		}
	}

	fn into_value(self) -> Value {
		let mut document = self.rest;

		document.insert(DAILY_NOTES_FOLDER_FIELD.to_string(), self.folder.into());
		document.insert(DAILY_NOTES_FORMAT_FIELD.to_string(), self.format.into());
		document.insert(DAILY_NOTES_TEMPLATE_FIELD.to_string(), self.template.into());

		Value::Object(document)
	}
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum DailyNotesAction {
	Set {
		folder: Option<String>,
		format: Option<String>,
		template: Option<String>,
	},
}

impl StateActions for DailyNotes {
	type Action = DailyNotesAction;

	fn apply(&mut self, action: Self::Action) {
		let DailyNotesAction::Set {
			folder,
			format,
			template,
		} = action;

		assign(&mut self.folder, folder);
		assign(&mut self.format, format);
		assign(&mut self.template, template);
	}
}

impl PathDocument for DailyNotes {
	const NAME: &'static str = DAILY_NOTES_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		rewrite_text_field(document, DAILY_NOTES_FOLDER_FIELD, from, to)
	}
}
