use super::{folders, sql};
use crate::error::{Error, Result};
use crate::model::{FileMeta, IndexedNotes, QueryResult, Value};
use rusqlite::types::{Value as SqlValue, ValueRef};
use rusqlite::{Connection, OptionalExtension, params_from_iter};
use std::collections::HashMap;

pub fn metas(connection: &Connection, folder_path: &str) -> Result<HashMap<String, FileMeta>> {
	let Some(folder_id) = folders::find(connection, folder_path)? else {
		return Ok(HashMap::new());
	};

	let mut statement = connection.prepare_cached(sql::SELECT_METAS)?;
	let rows = statement.query_map([folder_id], |row| {
		Ok((
			row.get::<_, String>(sql::metas_column::FILENAME)?,
			FileMeta {
				modified: row.get(sql::metas_column::MODIFIED)?,
				size: row.get(sql::metas_column::SIZE)?,
			},
		))
	})?;

	Ok(rows.collect::<std::result::Result<_, _>>()?)
}

pub fn created_of(
	connection: &Connection,
	folder_path: &str,
	filename: &str,
) -> Result<Option<i64>> {
	let Some(folder_id) = folders::find(connection, folder_path)? else {
		return Ok(None);
	};

	Ok(connection
		.prepare_cached(sql::SELECT_CREATED)?
		.query_row(rusqlite::params![folder_id, filename], |row| {
			row.get(sql::FIRST_COLUMN)
		})
		.optional()?)
}

pub fn indexed_notes(connection: &Connection) -> Result<IndexedNotes> {
	let mut statement = connection.prepare(&sql::with_folder_paths(sql::SELECT_INDEXED))?;
	let mut rows = statement.query([])?;
	let mut notes = IndexedNotes::default();

	while let Some(row) = rows.next()? {
		notes
			.folder_paths
			.push(row.get(sql::indexed_column::FOLDER_PATH)?);
		notes
			.filenames
			.push(row.get(sql::indexed_column::FILENAME)?);
		notes.modified.push(row.get(sql::indexed_column::MODIFIED)?);
	}

	Ok(notes)
}

pub fn query(
	connection: &Connection,
	statement_sql: &str,
	params: &[Value],
) -> Result<QueryResult> {
	let mut statement = connection.prepare(statement_sql)?;
	if !statement.readonly() {
		return Err(Error::InvalidQuery(statement_sql.to_string()));
	}

	let columns: Vec<String> = statement.column_names().map(str::to_string).collect();
	let bound: Vec<SqlValue> = params.iter().map(to_sql).collect();
	let mut rows = statement.query(params_from_iter(bound))?;
	let mut result = QueryResult {
		columns,
		rows: Vec::new(),
	};

	while let Some(row) = rows.next()? {
		let cells = (0..result.columns.len())
			.map(|index| row.get_ref(index).map(from_sql))
			.collect::<std::result::Result<Vec<_>, _>>()?;

		result.rows.push(cells);
	}

	Ok(result)
}

fn to_sql(value: &Value) -> SqlValue {
	match value {
		Value::Null => SqlValue::Null,
		Value::Integer(number) => SqlValue::Integer(*number),
		Value::Real(number) => SqlValue::Real(*number),
		Value::Text(text) => SqlValue::Text(text.clone()),
	}
}

fn from_sql(value: ValueRef<'_>) -> Value {
	match value {
		ValueRef::Null => Value::Null,
		ValueRef::Integer(number) => Value::Integer(number),
		ValueRef::Real(number) => Value::Real(number),
		ValueRef::Text(bytes) | ValueRef::Blob(bytes) => {
			Value::Text(String::from_utf8_lossy(bytes).into_owned())
		}
	}
}
