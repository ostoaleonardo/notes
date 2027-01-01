mod attachment_rows;
mod candidates;
mod connection_rows;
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
use crate::connections::NoteRecord;
use crate::error::Result;
use crate::model::{
	FileMeta, FileReferrer, IndexedNote, IndexedNotes, NoteRef, QueryResult, Value,
};
use rusqlite::{Connection, TransactionBehavior};
use std::collections::HashMap;
use std::path::Path;
use std::sync::Arc;
use std::sync::atomic::{AtomicU64, Ordering};

pub use link_notes::LinkNotes;
pub use search::{Candidate, Facets};

pub const FOLDER_PATHS_CTE: &str = sql::FOLDER_PATHS_CTE;

pub struct Index {
	connection: Connection,
	changes: Arc<AtomicU64>,
}

impl Index {
	pub fn open(path: impl AsRef<Path>, locale_tag: &str, changes: Arc<AtomicU64>) -> Result<Self> {
		let connection = Connection::open(path)?;
		schema::prepare(&connection, locale_tag)?;
		Ok(Self {
			connection,
			changes,
		})
	}

	pub fn metas(&self, folder_path: &str) -> Result<HashMap<String, FileMeta>> {
		reader::metas(&self.connection, folder_path)
	}

	pub fn attachment_paths(&self) -> Result<Vec<String>> {
		attachment_rows::all(&self.connection)
	}

	pub fn attachments_named(&self, name: &str) -> Result<Vec<String>> {
		attachment_rows::named(&self.connection, name)
	}

	pub fn file_referrers(&self) -> Result<Vec<FileReferrer>> {
		attachment_rows::referrers(&self.connection, sql::SELECT_FILE_REF_NAMES)
	}

	pub fn folder_links(&self) -> Result<Vec<FileReferrer>> {
		attachment_rows::referrers(&self.connection, sql::SELECT_FOLDER_LINKS)
	}

	pub fn replace_attachments(&mut self, files: &[(String, String)]) -> Result<()> {
		let transaction = self.immediate()?;
		attachment_rows::replace_all(&transaction, files)?;
		transaction.commit()?;
		self.record_change();

		Ok(())
	}

	pub fn indexed_notes(&self) -> Result<IndexedNotes> {
		reader::indexed_notes(&self.connection)
	}

	pub fn created_of(&self, folder_path: &str, filename: &str) -> Result<Option<i64>> {
		reader::created_of(&self.connection, folder_path, filename)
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
		self.record_change();

		Ok(())
	}

	pub fn delete_folder(&mut self, folder_path: &str) -> Result<()> {
		let transaction = self.immediate()?;
		writer::delete_folder(&transaction, folder_path)?;
		transaction.commit()?;
		self.record_change();

		Ok(())
	}

	pub fn rename_folder(&mut self, folder_path: &str, new_name: &str) -> Result<()> {
		let transaction = self.immediate()?;
		writer::rename_folder(&transaction, folder_path, new_name)?;
		transaction.commit()?;
		self.record_change();

		Ok(())
	}

	pub fn mark_stale(&mut self, folder_path: &str, limit: u32) -> Result<usize> {
		let transaction = self.immediate()?;
		let changed = writer::mark_stale(&transaction, folder_path, limit)?;
		transaction.commit()?;

		if changed > 0 {
			self.record_change();
		}

		Ok(changed)
	}

	fn record_change(&self) {
		self.changes.fetch_add(1, Ordering::AcqRel);
	}

	pub fn connection_notes(&self) -> Result<Vec<NoteRecord>> {
		connection_rows::load(&self.connection)
	}

	fn immediate(&mut self) -> Result<rusqlite::Transaction<'_>> {
		Ok(self
			.connection
			.transaction_with_behavior(TransactionBehavior::Immediate)?)
	}
}
