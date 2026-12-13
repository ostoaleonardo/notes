use super::PathDocument;
use super::settings::{Allowed, Field, SettingsSchema};
use crate::state::constants::{
	ATTACHMENT_FOLDER_FIELD, DEFAULT_ATTACHMENT_FOLDER, DEFAULT_DELETE_BEHAVIOR, DEFAULT_FONT_SIZE,
	DEFAULT_LINE_WIDTH, DEFAULT_NEW_FILE_LOCATION, DEFAULT_PDF_EMBED, DEFAULT_STARTUP_BEHAVIOR,
	DEFAULT_TAB_SIZE, DELETE_BEHAVIORS, FONT_SIZES, LINE_WIDTHS, NEW_FILE_FOLDER_FIELD,
	NEW_FILE_LOCATIONS, PDF_EMBEDS, REPOSITORY_FILE, STARTUP_BEHAVIORS, TAB_SIZES,
};
use crate::state::paths::rewrite_text_field;
use serde_json::Value;

pub struct RepositorySettings;

impl SettingsSchema for RepositorySettings {
	const NAME: &'static str = REPOSITORY_FILE;
	const FIELDS: &'static [Field] = &[
		Field::new(
			"startupBehavior",
			Allowed::Choice(&STARTUP_BEHAVIORS, DEFAULT_STARTUP_BEHAVIOR),
		),
		Field::new(
			"deleteBehavior",
			Allowed::Choice(&DELETE_BEHAVIORS, DEFAULT_DELETE_BEHAVIOR),
		),
		Field::new("fontSize", Allowed::Choice(&FONT_SIZES, DEFAULT_FONT_SIZE)),
		Field::new(
			"maxWidth",
			Allowed::Choice(&LINE_WIDTHS, DEFAULT_LINE_WIDTH),
		),
		Field::new("tabSize", Allowed::Number(&TAB_SIZES, DEFAULT_TAB_SIZE)),
		Field::new("lineNumbers", Allowed::Toggle(false)),
		Field::new("spellcheck", Allowed::Toggle(true)),
		Field::new("autocorrect", Allowed::Toggle(true)),
		Field::new("inlineTitle", Allowed::Toggle(true)),
		Field::new("pdfEmbed", Allowed::Choice(&PDF_EMBEDS, DEFAULT_PDF_EMBED)),
		Field::new("showProperties", Allowed::Toggle(true)),
		Field::new(
			"newFileLocation",
			Allowed::Choice(&NEW_FILE_LOCATIONS, DEFAULT_NEW_FILE_LOCATION),
		),
		Field::new(NEW_FILE_FOLDER_FIELD, Allowed::Text("")),
		Field::new(
			ATTACHMENT_FOLDER_FIELD,
			Allowed::Text(DEFAULT_ATTACHMENT_FOLDER),
		),
		Field::new("useMarkdownLinks", Allowed::Toggle(false)),
		Field::new("alwaysUpdateLinks", Allowed::Toggle(false)),
		Field::new("templateDateFormat", Allowed::Text("")),
		Field::new("templateTimeFormat", Allowed::Text("")),
	];
}

impl PathDocument for RepositorySettings {
	const NAME: &'static str = REPOSITORY_FILE;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool {
		let new_file = rewrite_text_field(document, NEW_FILE_FOLDER_FIELD, from, to);

		rewrite_text_field(document, ATTACHMENT_FOLDER_FIELD, from, to) | new_file
	}
}
