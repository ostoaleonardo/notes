use super::settings::{Allowed, Field, SettingsSchema};
use crate::state::constants::{
	DEFAULT_HISTORY_INTERVAL, DEFAULT_HISTORY_MAX_VERSIONS, DEFAULT_HISTORY_RETENTION,
	FILE_RECOVERY_FILE, HISTORY_INTERVALS, HISTORY_MAX_VERSIONS, HISTORY_RETENTIONS,
};

pub struct FileRecovery;

impl SettingsSchema for FileRecovery {
	const NAME: &'static str = FILE_RECOVERY_FILE;
	const FIELDS: &'static [Field] = &[
		Field::new(
			"interval",
			Allowed::Number(&HISTORY_INTERVALS, DEFAULT_HISTORY_INTERVAL),
		),
		Field::new(
			"retention",
			Allowed::Number(&HISTORY_RETENTIONS, DEFAULT_HISTORY_RETENTION),
		),
		Field::new(
			"maxVersions",
			Allowed::Number(&HISTORY_MAX_VERSIONS, DEFAULT_HISTORY_MAX_VERSIONS),
		),
	];
}
