use super::fields::array;
use super::{PathDocument, StateActions, StateDocument};
use crate::state::constants::{
	ITEM_PATH_FIELD, ITEM_SUBPATH_FIELD, ITEM_TIME_FIELD, ITEM_TYPE_FIELD, NOTE_ITEM_TYPE,
	PINNED_FILE,
};
use crate::state::paths::rewrite_item_paths;
use serde::Deserialize;
use serde_json::{Map, Value};
use std::collections::HashSet;

pub struct Pinned {
	pub items: Vec<Value>,
}

impl StateDocument for Pinned {
	const NAME: &'static str = PINNED_FILE;

	fn parse(value: Value) -> Self {
		Self {
			items: array(Some(value)),
		}
	}

	fn into_value(self) -> Value {
		Value::Array(self.items)
	}
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum PinnedAction {
	SetPaths { paths: Vec<String>, now: u64 },
}

fn note_path(item: &Value) -> Option<&str> {
	let is_note = item.get(ITEM_TYPE_FIELD).and_then(Value::as_str) == Some(NOTE_ITEM_TYPE);
	let has_subpath = item
		.get(ITEM_SUBPATH_FIELD)
		.and_then(Value::as_str)
		.is_some_and(|subpath| !subpath.is_empty());

	if !is_note || has_subpath {
		return None;
	}

	item.get(ITEM_PATH_FIELD)?.as_str()
}

fn note_item(path: &str, now: u64) -> Value {
	let mut item = Map::new();

	item.insert(ITEM_TYPE_FIELD.to_string(), NOTE_ITEM_TYPE.into());
	item.insert(ITEM_TIME_FIELD.to_string(), now.into());
	item.insert(ITEM_PATH_FIELD.to_string(), path.into());

	Value::Object(item)
}

impl StateActions for Pinned {
	type Action = PinnedAction;

	fn apply(&mut self, action: Self::Action) {
		let PinnedAction::SetPaths { paths, now } = action;
		let next: HashSet<&str> = paths.iter().map(String::as_str).collect();

		self.items
			.retain(|item| note_path(item).is_none_or(|path| next.contains(path)));

		let mut present: HashSet<String> = self
			.items
			.iter()
			.filter_map(note_path)
			.map(str::to_string)
			.collect();

		for path in &paths {
			if present.insert(path.clone()) {
				self.items.push(note_item(path, now));
			}
		}
	}
}

impl PathDocument for Pinned {
	const NAME: &'static str = PINNED_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		rewrite_item_paths(document, ITEM_PATH_FIELD, from, to)
	}
}
