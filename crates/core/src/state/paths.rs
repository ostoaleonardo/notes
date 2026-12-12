use super::constants::{
	ATTACHMENT_FOLDER_FIELD, DAILY_NOTES_FILE, DAILY_NOTES_FOLDER_FIELD, DRAWER_COLLAPSED_FIELD,
	DRAWER_FILE, ITEM_PATH_FIELD, NEW_FILE_FOLDER_FIELD, PATH_SEPARATOR, PINNED_FILE,
	RECENTS_ACTIVE_FIELD, RECENTS_FILE, RECENTS_LIST_FIELD, REPOSITORY_FILE,
};
use serde_json::Value;

pub enum PathField {
	Text(&'static str),
	List(&'static str),
	Items,
}

pub struct PathFile {
	pub name: &'static str,
	pub fields: &'static [PathField],
}

pub const PATH_FILES: &[PathFile] = &[
	PathFile {
		name: PINNED_FILE,
		fields: &[PathField::Items],
	},
	PathFile {
		name: RECENTS_FILE,
		fields: &[
			PathField::Text(RECENTS_ACTIVE_FIELD),
			PathField::List(RECENTS_LIST_FIELD),
		],
	},
	PathFile {
		name: DRAWER_FILE,
		fields: &[PathField::List(DRAWER_COLLAPSED_FIELD)],
	},
	PathFile {
		name: DAILY_NOTES_FILE,
		fields: &[PathField::Text(DAILY_NOTES_FOLDER_FIELD)],
	},
	PathFile {
		name: REPOSITORY_FILE,
		fields: &[
			PathField::Text(NEW_FILE_FOLDER_FIELD),
			PathField::Text(ATTACHMENT_FOLDER_FIELD),
		],
	},
];

pub fn rewrite_path(path: &str, from: &str, to: &str) -> String {
	if from.is_empty() {
		return path.to_string();
	}

	if path == from {
		return to.to_string();
	}

	match path
		.strip_prefix(from)
		.and_then(|rest| rest.strip_prefix(PATH_SEPARATOR))
	{
		Some(rest) => format!("{to}{PATH_SEPARATOR}{rest}"),
		None => path.to_string(),
	}
}

fn rewrite_text(value: &mut Value, from: &str, to: &str) -> bool {
	let Value::String(path) = value else {
		return false;
	};

	let next = rewrite_path(path, from, to);

	if next == *path {
		return false;
	}

	*path = next;

	true
}

fn rewrite_each<'a>(values: impl Iterator<Item = &'a mut Value>, from: &str, to: &str) -> bool {
	values.fold(false, |changed, value| {
		rewrite_text(value, from, to) | changed
	})
}

fn dedupe(values: &mut Vec<Value>) {
	let mut seen: Vec<Value> = Vec::with_capacity(values.len());

	values.retain(|value| {
		if seen.contains(value) {
			return false;
		}

		seen.push(value.clone());

		true
	});
}

impl PathField {
	fn rewrite(&self, document: &mut Value, from: &str, to: &str) -> bool {
		match self {
			Self::Text(key) => document
				.get_mut(*key)
				.is_some_and(|value| rewrite_text(value, from, to)),
			Self::List(key) => {
				let Some(Value::Array(values)) = document.get_mut(*key) else {
					return false;
				};

				let changed = rewrite_each(values.iter_mut(), from, to);

				if changed {
					dedupe(values);
				}

				changed
			}
			Self::Items => {
				let Value::Array(items) = document else {
					return false;
				};

				rewrite_each(
					items
						.iter_mut()
						.filter_map(|item| item.get_mut(ITEM_PATH_FIELD)),
					from,
					to,
				)
			}
		}
	}
}

impl PathFile {
	pub fn rewrite(&self, document: &mut Value, from: &str, to: &str) -> bool {
		self.fields.iter().fold(false, |changed, field| {
			field.rewrite(document, from, to) | changed
		})
	}
}
