use super::fields::{assign_allowed, object, one_of, texts};
use super::{PathDocument, StateActions, StateDocument};
use crate::state::constants::{
	DEFAULT_DRAWER_VIEW, DEFAULT_NOTE_SORT, DEFAULT_TAG_SORT, DRAWER_COLLAPSED_FIELD, DRAWER_FILE,
	DRAWER_SORT_FIELD, DRAWER_TAG_SORT_FIELD, DRAWER_VIEW_FIELD, DRAWER_VIEWS, NOTE_SORTS,
	TAG_SORTS,
};
use crate::state::paths::rewrite_list_field;
use serde::Deserialize;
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

#[derive(Deserialize)]
#[serde(
	tag = "type",
	rename_all = "camelCase",
	rename_all_fields = "camelCase"
)]
pub enum DrawerAction {
	Set {
		sort: Option<String>,
		tag_sort: Option<String>,
		view: Option<String>,
	},
	SetCollapsed {
		paths: Vec<String>,
	},
}

impl StateActions for Drawer {
	type Action = DrawerAction;

	fn apply(&mut self, action: Self::Action) {
		match action {
			DrawerAction::Set {
				sort,
				tag_sort,
				view,
			} => {
				assign_allowed(&mut self.sort, sort, &NOTE_SORTS);
				assign_allowed(&mut self.tag_sort, tag_sort, &TAG_SORTS);
				assign_allowed(&mut self.view, view, &DRAWER_VIEWS);
			}
			DrawerAction::SetCollapsed { paths } => self.collapsed = paths,
		}
	}
}

impl PathDocument for Drawer {
	const NAME: &'static str = DRAWER_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		rewrite_list_field(document, DRAWER_COLLAPSED_FIELD, from, to)
	}
}
