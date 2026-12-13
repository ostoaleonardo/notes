use super::PathDocument;
use crate::state::constants::{ATTACHMENT_FOLDER_FIELD, NEW_FILE_FOLDER_FIELD, REPOSITORY_FILE};
use crate::state::paths::rewrite_text_field;
use serde_json::Value;

pub struct RepositorySettings;

impl PathDocument for RepositorySettings {
	const NAME: &'static str = REPOSITORY_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		let new_file = rewrite_text_field(document, NEW_FILE_FOLDER_FIELD, from, to);

		rewrite_text_field(document, ATTACHMENT_FOLDER_FIELD, from, to) | new_file
	}
}
