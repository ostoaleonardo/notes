use super::{folders, sql};
use crate::collation::SortKeys;
use crate::convert::count_i64;
use crate::error::Result;
use crate::model::{FileRef, IndexedNote, Link, Property, Tag};
use rusqlite::{Transaction, params};

pub fn write_batch(
	transaction: &Transaction<'_>,
	folder_path: &str,
	notes: &[IndexedNote],
	removed: &[String],
	keys: &SortKeys,
) -> Result<()> {
	let folder_id = if notes.is_empty() {
		folders::find(transaction, folder_path)?
	} else {
		Some(folders::ensure(transaction, folder_path)?)
	};

	let Some(folder_id) = folder_id else {
		return Ok(());
	};

	for filename in removed {
		delete_existing(transaction, folder_id, filename)?;
	}

	for note in notes {
		let previous = delete_existing(transaction, folder_id, &note.input.filename)?;
		insert(
			transaction,
			folder_id,
			note,
			created_of(note, previous),
			keys,
		)?;
	}

	Ok(())
}

pub fn delete_folder(transaction: &Transaction<'_>, folder_path: &str) -> Result<()> {
	folders::delete(transaction, folder_path)
}

pub fn rename_folder(
	transaction: &Transaction<'_>,
	folder_path: &str,
	new_name: &str,
) -> Result<()> {
	folders::rename(transaction, folder_path, new_name)
}

pub fn mark_stale(transaction: &Transaction<'_>, folder_path: &str, limit: u32) -> Result<usize> {
	let Some(folder_id) = folders::find(transaction, folder_path)? else {
		return Ok(0);
	};

	Ok(transaction.execute(sql::MARK_NOTES_STALE, params![folder_id, limit])?)
}

fn created_of(note: &IndexedNote, previous: Option<i64>) -> i64 {
	let modified = note.input.modified;

	[note.input.created, previous]
		.into_iter()
		.flatten()
		.fold(modified, i64::min)
}

fn delete_existing(
	transaction: &Transaction<'_>,
	folder_id: i64,
	filename: &str,
) -> Result<Option<i64>> {
	let mut previous = None;
	let note_id: Option<i64> = transaction
		.prepare_cached(sql::SELECT_NOTE_ID)?
		.query_row(params![folder_id, filename], |row| {
			row.get(sql::FIRST_COLUMN)
		})
		.ok();

	if let Some(note_id) = note_id {
		previous = transaction
			.prepare_cached(sql::SELECT_CREATED_BY_ID)?
			.query_row([note_id], |row| row.get(sql::FIRST_COLUMN))
			.ok();
		transaction
			.prepare_cached(sql::DELETE_FTS)?
			.execute([note_id])?;
		transaction
			.prepare_cached(sql::DELETE_NOTE)?
			.execute([note_id])?;
	}

	Ok(previous)
}

fn insert(
	transaction: &Transaction<'_>,
	folder_id: i64,
	note: &IndexedNote,
	created: i64,
	keys: &SortKeys,
) -> Result<()> {
	let input = &note.input;
	let parsed = &note.parsed;
	let title = title_of(&input.filename);

	transaction
		.prepare_cached(sql::INSERT_NOTE)?
		.execute(params![
			folder_id,
			input.filename,
			title,
			keys.key(title),
			input.modified,
			input.size,
			i64::from(parsed.invalid_frontmatter),
			parsed.frontmatter,
			created,
		])?;

	let note_id = transaction.last_insert_rowid();

	insert_tags(transaction, note_id, &parsed.tags)?;
	insert_links(transaction, note_id, &parsed.links)?;
	insert_all(
		transaction,
		sql::INSERT_MARKDOWN_LINK,
		note_id,
		&parsed.markdown_links,
	)?;
	insert_properties(transaction, note_id, &parsed.properties)?;
	insert_file_refs(transaction, note_id, &parsed.file_refs)?;

	transaction
		.prepare_cached(sql::INSERT_FTS)?
		.execute(params![note_id, title, parsed.content])?;

	Ok(())
}

fn insert_tags(transaction: &Transaction<'_>, note_id: i64, tags: &[Tag]) -> Result<()> {
	let mut prepared = transaction.prepare_cached(sql::INSERT_TAG)?;

	for (position, tag) in tags.iter().enumerate() {
		prepared.execute(params![
			note_id,
			count_i64(position),
			tag.name,
			i64::from(tag.inline)
		])?;
	}

	Ok(())
}

fn insert_file_refs(
	transaction: &Transaction<'_>,
	note_id: i64,
	references: &[FileRef],
) -> Result<()> {
	let mut prepared = transaction.prepare_cached(sql::INSERT_FILE_REF)?;

	for (position, reference) in references.iter().enumerate() {
		prepared.execute(params![
			note_id,
			count_i64(position),
			reference.syntax.as_str(),
			reference.target,
			reference.name
		])?;
	}

	Ok(())
}

fn insert_properties(
	transaction: &Transaction<'_>,
	note_id: i64,
	properties: &[Property],
) -> Result<()> {
	let mut prepared = transaction.prepare_cached(sql::INSERT_PROPERTY)?;

	for (position, property) in properties.iter().enumerate() {
		prepared.execute(params![
			note_id,
			count_i64(position),
			property.key,
			property.value
		])?;
	}

	Ok(())
}

fn insert_links(transaction: &Transaction<'_>, note_id: i64, links: &[Link]) -> Result<()> {
	let mut prepared = transaction.prepare_cached(sql::INSERT_LINK)?;

	for (position, link) in links.iter().enumerate() {
		prepared.execute(params![
			note_id,
			count_i64(position),
			link.text,
			link.name,
			link.anchor_name
		])?;
	}

	Ok(())
}

fn insert_all(
	transaction: &Transaction<'_>,
	statement: &str,
	note_id: i64,
	values: &[String],
) -> Result<()> {
	let mut prepared = transaction.prepare_cached(statement)?;

	for (position, value) in values.iter().enumerate() {
		prepared.execute(params![note_id, count_i64(position), value])?;
	}

	Ok(())
}

fn title_of(filename: &str) -> &str {
	let end = filename.len().saturating_sub(sql::NOTE_EXTENSION_LENGTH);
	filename.get(..end).unwrap_or(filename)
}
