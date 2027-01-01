use super::{folders, sql};
use crate::error::Result;
use crate::syntax::normalize;
use rusqlite::{Connection, Params, params};

fn paths(connection: &Connection, statement: &str, params: impl Params) -> Result<Vec<String>> {
	let mut prepared = connection.prepare_cached(&sql::with_folder_paths(statement))?;
	let found = prepared
		.query_map(params, |row| {
			let folder: String = row.get(sql::attachment_column::FOLDER)?;
			let filename: String = row.get(sql::attachment_column::FILENAME)?;

			Ok(sql::file_path(&folder, &filename))
		})?
		.collect::<rusqlite::Result<Vec<String>>>()?;

	Ok(found)
}

pub fn all(connection: &Connection) -> Result<Vec<String>> {
	let mut found = paths(connection, sql::SELECT_ATTACHMENTS, [])?;

	found.sort();

	Ok(found)
}

pub fn named(connection: &Connection, name: &str) -> Result<Vec<String>> {
	let mut found = paths(connection, sql::SELECT_ATTACHMENTS_BY_NAME, [name])?;

	found.sort_by_key(|path| {
		(
			path.matches(sql::FOLDER_PATH_SEPARATOR).count(),
			path.clone(),
		)
	});

	Ok(found)
}

pub fn replace_all(connection: &Connection, files: &[(String, String)]) -> Result<()> {
	connection.execute(sql::DELETE_ALL_ATTACHMENTS, [])?;

	let mut prepared = connection.prepare_cached(sql::INSERT_ATTACHMENT)?;

	for (folder, filename) in files {
		let folder_id = folders::ensure(connection, folder)?;

		prepared.execute(params![folder_id, filename, normalize(filename)])?;
	}

	Ok(())
}
