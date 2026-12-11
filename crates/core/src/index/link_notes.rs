use super::sql;
use crate::error::Result;
use crate::links::{FolderPathByNote, LinkNote};
use crate::model::note_path;
use rusqlite::Connection;

#[derive(Default)]
pub struct LinkNotes {
	pub notes: Vec<LinkNote>,
	pub folders: FolderPathByNote,
}

pub fn load(connection: &Connection) -> Result<LinkNotes> {
	let mut statement = connection.prepare(&sql::with_folder_paths(sql::LINK_NOTES))?;
	let mut rows = statement.query([])?;
	let mut loaded = LinkNotes::default();

	while let Some(row) = rows.next()? {
		let folder: String = row.get(sql::link_note_column::FOLDER_PATH)?;
		let filename: String = row.get(sql::link_note_column::FILENAME)?;
		let aliases: Option<String> = row.get(sql::link_note_column::ALIASES)?;
		let path = note_path(&folder, &filename);

		loaded.folders.insert(path.clone(), folder);
		loaded.notes.push(LinkNote {
			path,
			title: row.get(sql::link_note_column::TITLE)?,
			aliases: aliases.map(|value| alias_list(&value)).unwrap_or_default(),
		});
	}

	Ok(loaded)
}

pub(super) fn alias_list(value: &str) -> Vec<String> {
	match serde_json::from_str::<serde_json::Value>(value) {
		Ok(serde_json::Value::String(alias)) => vec![alias],
		Ok(serde_json::Value::Array(items)) => items
			.into_iter()
			.filter_map(|item| match item {
				serde_json::Value::String(alias) => Some(alias),
				_ => None,
			})
			.collect(),
		_ => Vec::new(),
	}
}
