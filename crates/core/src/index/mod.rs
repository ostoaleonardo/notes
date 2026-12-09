mod candidates;
mod constants;
mod folders;
mod link_notes;
mod notes_json;
mod reader;
mod schema;
mod search;
mod sql;
mod writer;

use crate::collation::SortKeys;
use crate::error::Result;
use crate::model::{FileMeta, IndexedNote, IndexedNotes, NoteRef, QueryResult, Value};
use rusqlite::{Connection, TransactionBehavior};
use std::collections::HashMap;
use std::path::Path;

pub use link_notes::LinkNotes;
pub use search::{Candidate, Facets};

pub const FOLDER_PATHS_CTE: &str = sql::FOLDER_PATHS_CTE;

pub struct Index {
	connection: Connection,
}

impl Index {
	pub fn open(path: impl AsRef<Path>, locale_tag: &str) -> Result<Self> {
		let connection = Connection::open(path)?;
		schema::prepare(&connection, locale_tag)?;
		Ok(Self { connection })
	}

	pub fn metas(&self, folder_path: &str) -> Result<HashMap<String, FileMeta>> {
		reader::metas(&self.connection, folder_path)
	}

	pub fn indexed_notes(&self) -> Result<IndexedNotes> {
		reader::indexed_notes(&self.connection)
	}

	pub fn query(&self, statement: &str, params: &[Value]) -> Result<QueryResult> {
		reader::query(&self.connection, statement, params)
	}

	pub fn search_candidates(&self, statement: &str, params: &[String]) -> Result<Vec<Candidate>> {
		search::candidates(&self.connection, statement, params)
	}

	pub fn facets(&self, note_ids: &[i64]) -> Result<Facets> {
		search::facets(&self.connection, note_ids)
	}

	pub fn list_notes(&self, folder_paths: &[String]) -> Result<String> {
		notes_json::list(&self.connection, folder_paths)
	}

	pub fn backlink_candidates(
		&self,
		names: &[String],
		markdown_target: &str,
	) -> Result<Vec<NoteRef>> {
		candidates::backlinks(&self.connection, names, markdown_target)
	}

	pub fn link_notes(&self) -> Result<LinkNotes> {
		link_notes::load(&self.connection)
	}

	pub fn mention_candidates(&self, terms: &[String]) -> Result<Option<Vec<NoteRef>>> {
		candidates::mentions(&self.connection, terms)
	}

	pub fn write(
		&mut self,
		folder_path: &str,
		notes: &[IndexedNote],
		removed: &[String],
		keys: &SortKeys,
	) -> Result<()> {
		let transaction = self.immediate()?;
		writer::write_batch(&transaction, folder_path, notes, removed, keys)?;
		transaction.commit()?;

		Ok(())
	}

	pub fn delete_folder(&mut self, folder_path: &str) -> Result<()> {
		let transaction = self.immediate()?;
		writer::delete_folder(&transaction, folder_path)?;
		transaction.commit()?;

		Ok(())
	}

	pub fn rename_folder(&mut self, folder_path: &str, new_name: &str) -> Result<()> {
		let transaction = self.immediate()?;
		writer::rename_folder(&transaction, folder_path, new_name)?;
		transaction.commit()?;

		Ok(())
	}

	pub fn mark_stale(&mut self, folder_path: &str, limit: u32) -> Result<usize> {
		let transaction = self.immediate()?;
		let changed = writer::mark_stale(&transaction, folder_path, limit)?;
		transaction.commit()?;

		Ok(changed)
	}

	fn immediate(&mut self) -> Result<rusqlite::Transaction<'_>> {
		Ok(self
			.connection
			.transaction_with_behavior(TransactionBehavior::Immediate)?)
	}
}
