use super::fields::{object, push_front, text, texts};
use super::{PathDocument, StateActions, StateDocument};
use crate::state::constants::{
	RECENT_NOTES_LIMIT, RECENTS_ACTIVE_FIELD, RECENTS_FILE, RECENTS_LIST_FIELD,
};
use crate::state::paths::{rewrite_list_field, rewrite_text_field};
use serde::Deserialize;
use serde_json::{Map, Value};

pub struct Recents {
	pub active: String,
	pub recents: Vec<String>,
	pub rest: Map<String, Value>,
}

impl StateDocument for Recents {
	const NAME: &'static str = RECENTS_FILE;

	fn parse(value: Value) -> Self {
		let mut rest = object(value);

		Self {
			active: text(rest.remove(RECENTS_ACTIVE_FIELD)).unwrap_or_default(),
			recents: texts(rest.remove(RECENTS_LIST_FIELD)),
			rest,
		}
	}

	fn into_value(self) -> Value {
		let mut document = self.rest;

		document.insert(RECENTS_ACTIVE_FIELD.to_string(), self.active.into());
		document.insert(RECENTS_LIST_FIELD.to_string(), self.recents.into());

		Value::Object(document)
	}
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum RecentsAction {
	Register { path: String },
	Remove { path: String },
	Clear,
	ClearActive,
}

impl StateActions for Recents {
	type Action = RecentsAction;

	fn apply(&mut self, action: Self::Action) {
		match action {
			RecentsAction::Register { path } => {
				push_front(&mut self.recents, path.clone(), RECENT_NOTES_LIMIT);
				self.active = path;
			}
			RecentsAction::Remove { path } => self.recents.retain(|entry| *entry != path),
			RecentsAction::Clear => self.recents.clear(),
			RecentsAction::ClearActive => self.active.clear(),
		}
	}
}

impl PathDocument for Recents {
	const NAME: &'static str = RECENTS_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		let active = rewrite_text_field(document, RECENTS_ACTIVE_FIELD, from, to);

		rewrite_list_field(document, RECENTS_LIST_FIELD, from, to) | active
	}
}
