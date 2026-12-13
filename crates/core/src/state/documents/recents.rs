use super::fields::{object, text, texts};
use super::{PathDocument, StateDocument};
use crate::state::constants::{RECENTS_ACTIVE_FIELD, RECENTS_FILE, RECENTS_LIST_FIELD};
use crate::state::paths::{rewrite_list_field, rewrite_text_field};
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

impl PathDocument for Recents {
	const NAME: &'static str = RECENTS_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		let active = rewrite_text_field(document, RECENTS_ACTIVE_FIELD, from, to);

		rewrite_list_field(document, RECENTS_LIST_FIELD, from, to) | active
	}
}
