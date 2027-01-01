use super::{folders, sql};
use crate::error::Result;
use crate::syntax::normalize;
use rusqlite::{Connection, params};

pub fn list(connection: &Connection, folder_path: &str) -> Result<Vec<String>> {
	let Some(folder_id) = folders::find(connection, folder_path)? else {
		return Ok(Vec::new());
	};

	let filenames = connection
		.prepare_cached(sql::SELECT_ATTACHMENTS)?
		.query_map([folder_id], |row| row.get(sql::FIRST_COLUMN))?
		.collect::<rusqlite::Result<Vec<String>>>()?;

	Ok(filenames)
}

pub fn replace(connection: &Connection, folder_path: &str, filenames: &[String]) -> Result<()> {
	let folder_id = folders::ensure(connection, folder_path)?;

	connection
		.prepare_cached(sql::DELETE_ATTACHMENTS)?
		.execute([folder_id])?;

	let mut prepared = connection.prepare_cached(sql::INSERT_ATTACHMENT)?;

	for filename in filenames {
		prepared.execute(params![folder_id, filename, normalize(filename)])?;
	}

	Ok(())
}
