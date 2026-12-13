use super::fields::array;
use super::{PathDocument, StateDocument};
use crate::state::constants::{ITEM_PATH_FIELD, PINNED_FILE};
use crate::state::paths::rewrite_item_paths;
use serde_json::Value;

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

impl PathDocument for Pinned {
	const NAME: &'static str = PINNED_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		rewrite_item_paths(document, ITEM_PATH_FIELD, from, to)
	}
}
