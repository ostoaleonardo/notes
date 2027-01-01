use super::{folders, sql};
use crate::error::Result;
use crate::links::sort_by_depth;
use crate::model::FileReferrer;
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

	sort_by_depth(&mut found);

	Ok(found)
}

pub fn referrers(connection: &Connection) -> Result<Vec<FileReferrer>> {
	let mut prepared =
		connection.prepare_cached(&sql::with_folder_paths(sql::SELECT_FILE_REF_NAMES))?;
	let found = prepared
		.query_map([], |row| {
			let folder: String = row.get(sql::file_ref_column::FOLDER)?;
			let filename: String = row.get(sql::file_ref_column::FILENAME)?;
			let name: String = row.get(sql::file_ref_column::NAME)?;

			Ok(FileReferrer {
				path: sql::file_path(&folder, &filename),
				name,
				modified: row.get(sql::file_ref_column::MODIFIED)?,
			})
		})?
		.collect::<rusqlite::Result<Vec<_>>>()?;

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
