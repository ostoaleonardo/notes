use super::sql;
use crate::error::Result;
use rusqlite::{Connection, OptionalExtension, params};

fn root(connection: &Connection) -> Result<i64> {
	Ok(connection
		.prepare_cached(sql::SELECT_ROOT_FOLDER)?
		.query_row([], |row| row.get(sql::FIRST_COLUMN))?)
}

fn segments(path: &str) -> impl Iterator<Item = &str> {
	path.split(sql::FOLDER_PATH_SEPARATOR)
		.filter(|segment| !segment.is_empty())
}

fn child(connection: &Connection, parent_id: i64, name: &str) -> Result<Option<i64>> {
	Ok(connection
		.prepare_cached(sql::SELECT_CHILD_FOLDER)?
		.query_row(params![parent_id, name], |row| row.get(sql::FIRST_COLUMN))
		.optional()?)
}

pub fn find(connection: &Connection, path: &str) -> Result<Option<i64>> {
	let mut current = root(connection)?;

	for name in segments(path) {
		match child(connection, current, name)? {
			Some(folder_id) => current = folder_id,
			None => return Ok(None),
		}
	}

	Ok(Some(current))
}

pub fn ensure(connection: &Connection, path: &str) -> Result<i64> {
	let mut current = root(connection)?;

	for name in segments(path) {
		current = match child(connection, current, name)? {
			Some(folder_id) => folder_id,
			None => {
				connection
					.prepare_cached(sql::INSERT_FOLDER)?
					.execute(params![current, name])?;
				connection.last_insert_rowid()
			}
		};
	}

	Ok(current)
}

pub fn rename(connection: &Connection, path: &str, new_name: &str) -> Result<()> {
	if let Some(folder_id) = find(connection, path)? {
		connection
			.prepare_cached(sql::RENAME_FOLDER)?
			.execute(params![folder_id, new_name])?;
	}

	Ok(())
}

pub fn delete(connection: &Connection, path: &str) -> Result<()> {
	let Some(folder_id) = find(connection, path)? else {
		return Ok(());
	};

	connection.execute(sql::DELETE_FTS_BY_FOLDER_TREE, [folder_id])?;

	if segments(path).next().is_none() {
		connection.execute(sql::DELETE_NOTES_BY_FOLDER, [folder_id])?;
		connection.execute(sql::DELETE_ATTACHMENTS, [folder_id])?;
		connection.execute(sql::DELETE_CHILD_FOLDERS, [folder_id])?;
	} else {
		connection.execute(sql::DELETE_FOLDER, [folder_id])?;
	}

	Ok(())
}
