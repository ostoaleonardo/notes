use super::settings::{Allowed, Field, SettingsSchema};
use crate::state::constants::{
	ACCENTS, APPEARANCE_FILE, DEFAULT_ACCENT, DEFAULT_HEADING_FONT, DEFAULT_THEME, HEADING_FONTS,
	THEMES,
};

pub struct Appearance;

impl SettingsSchema for Appearance {
	const NAME: &'static str = APPEARANCE_FILE;
	const FIELDS: &'static [Field] = &[
		Field::new("theme", Allowed::Choice(&THEMES, DEFAULT_THEME)),
		Field::new("accent", Allowed::Choice(&ACCENTS, DEFAULT_ACCENT)),
		Field::new(
			"headingFont",
			Allowed::Choice(&HEADING_FONTS, DEFAULT_HEADING_FONT),
		),
	];
}
