use super::link_notes::alias_list;
use super::sql;
use crate::connections::NoteRecord;
use crate::error::Result;
use crate::model::note_path;
use rusqlite::Connection;
use std::collections::HashMap;

pub fn load(connection: &Connection) -> Result<Vec<NoteRecord>> {
	let mut records = Vec::new();
	let mut positions: HashMap<i64, usize> = HashMap::new();

	let mut notes = connection.prepare(&sql::with_folder_paths(sql::CONNECTION_NOTES))?;
	let mut rows = notes.query([])?;

	while let Some(row) = rows.next()? {
		let note_id: i64 = row.get(sql::connection_column::NOTE_ID)?;
		let folder: String = row.get(sql::connection_column::PATH)?;
		let filename: String = row.get(sql::connection_column::FILENAME)?;
		let aliases: Option<String> = row.get(sql::connection_column::ALIASES)?;

		positions.insert(note_id, records.len());
		records.push(NoteRecord {
			path: note_path(&folder, &filename),
			filename,
			title: row.get(sql::connection_column::TITLE)?,
			folder,
			aliases: aliases.map(|value| alias_list(&value)).unwrap_or_default(),
			tags: Vec::new(),
			links: Vec::new(),
		});
	}

	let mut tags = connection.prepare(sql::CONNECTION_TAGS)?;
	let mut rows = tags.query([])?;

	while let Some(row) = rows.next()? {
		let note_id: i64 = row.get(sql::connection_column::NOTE_ID)?;

		if let Some(position) = positions.get(&note_id) {
			records[*position]
				.tags
				.push(row.get(sql::connection_column::VALUE)?);
		}
	}

	let mut links = connection.prepare(sql::CONNECTION_LINKS)?;
	let mut rows = links.query([])?;

	while let Some(row) = rows.next()? {
		let note_id: i64 = row.get(sql::connection_column::NOTE_ID)?;

		if let Some(position) = positions.get(&note_id) {
			records[*position]
				.links
				.push(row.get(sql::connection_column::VALUE)?);
		}
	}

	Ok(records)
}
