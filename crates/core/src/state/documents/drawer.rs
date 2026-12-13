use super::fields::{object, one_of, texts};
use super::{PathDocument, StateDocument};
use crate::state::constants::{
	DEFAULT_DRAWER_VIEW, DEFAULT_NOTE_SORT, DEFAULT_TAG_SORT, DRAWER_COLLAPSED_FIELD, DRAWER_FILE,
	DRAWER_SORT_FIELD, DRAWER_TAG_SORT_FIELD, DRAWER_VIEW_FIELD, DRAWER_VIEWS, NOTE_SORTS,
	TAG_SORTS,
};
use crate::state::paths::rewrite_list_field;
use serde_json::{Map, Value};

pub struct Drawer {
	pub sort: String,
	pub tag_sort: String,
	pub view: String,
	pub collapsed: Vec<String>,
	pub rest: Map<String, Value>,
}

impl StateDocument for Drawer {
	const NAME: &'static str = DRAWER_FILE;

	fn parse(value: Value) -> Self {
		let mut rest = object(value);

		Self {
			sort: one_of(
				rest.remove(DRAWER_SORT_FIELD),
				&NOTE_SORTS,
				DEFAULT_NOTE_SORT,
			),
			tag_sort: one_of(
				rest.remove(DRAWER_TAG_SORT_FIELD),
				&TAG_SORTS,
				DEFAULT_TAG_SORT,
			),
			view: one_of(
				rest.remove(DRAWER_VIEW_FIELD),
				&DRAWER_VIEWS,
				DEFAULT_DRAWER_VIEW,
			),
			collapsed: texts(rest.remove(DRAWER_COLLAPSED_FIELD)),
			rest,
		}
	}

	fn into_value(self) -> Value {
		let mut document = self.rest;

		document.insert(DRAWER_SORT_FIELD.to_string(), self.sort.into());
		document.insert(DRAWER_TAG_SORT_FIELD.to_string(), self.tag_sort.into());
		document.insert(DRAWER_VIEW_FIELD.to_string(), self.view.into());
		document.insert(DRAWER_COLLAPSED_FIELD.to_string(), self.collapsed.into());

		Value::Object(document)
	}
}

impl PathDocument for Drawer {
	const NAME: &'static str = DRAWER_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		rewrite_list_field(document, DRAWER_COLLAPSED_FIELD, from, to)
	}
}
