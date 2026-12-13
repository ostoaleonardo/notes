mod daily_notes;
mod drawer;
mod fields;
mod operations;
mod pinned;
mod recents;
mod repository;
mod searches;

pub use daily_notes::DailyNotes;
pub use drawer::Drawer;
pub use operations::{apply, normalize};
pub use pinned::Pinned;
pub use recents::Recents;
pub use repository::RepositorySettings;
pub use searches::{SavedSearch, Searches};

use serde::de::DeserializeOwned;
use serde_json::Value;

pub trait PathDocument {
	const NAME: &'static str;

	fn rewrite_paths(document: &mut Value, from: &str, to: &str) -> bool;
}

pub trait StateDocument {
	const NAME: &'static str;

	fn parse(value: Value) -> Self;

	fn into_value(self) -> Value;
}

pub trait StateActions: StateDocument {
	type Action: DeserializeOwned;

	fn apply(&mut self, action: Self::Action);
}

pub type Rewrite = fn(&mut Value, &str, &str) -> bool;

pub const PATH_DOCUMENTS: &[(&str, Rewrite)] = &[
	(
		<Pinned as PathDocument>::NAME,
		<Pinned as PathDocument>::rewrite_paths,
	),
	(
		<Recents as PathDocument>::NAME,
		<Recents as PathDocument>::rewrite_paths,
	),
	(
		<Drawer as PathDocument>::NAME,
		<Drawer as PathDocument>::rewrite_paths,
	),
	(
		<DailyNotes as PathDocument>::NAME,
		<DailyNotes as PathDocument>::rewrite_paths,
	),
	(RepositorySettings::NAME, RepositorySettings::rewrite_paths),
];
