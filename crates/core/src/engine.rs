use crate::collation::SortKeys;
use crate::constants::{FACET_CHUNK, NOTE_PATH_SEPARATOR};
use crate::convert::{count_u32, millis_u64};
use crate::error::Result;
use crate::index::{Candidate, Facets, Index};
use crate::links::{
	Candidate as LinkCandidate, LinkNote, NoteIndex, apply_overlay, find_backlinks, link_names,
};
use crate::model::{
	BatchStats, IndexedNote, IndexedNotes, NoteFile, NoteInput, NoteRef, QueryResult,
	ReconcilePlan, ScannedFile, Value, note_path,
};
use crate::pool::{Lease, Pool};
use crate::reconcile;
use crate::search::{self, BodyCache, Combined, SearchRequest, SearchSession, Warmup};
use crate::source::NoteReader;
use crate::syntax::{body_of, parse_note};
use rayon::prelude::*;
use std::path::PathBuf;
use std::sync::Arc;
use std::time::Instant;

pub struct Engine {
	pool: Pool,
	sort_keys: SortKeys,
	bodies: Arc<BodyCache>,
}

impl Engine {
	pub fn new(database_path: impl Into<PathBuf>, locale_tag: &str) -> Result<Self> {
		Ok(Self {
			pool: Pool::new(database_path.into(), locale_tag.to_string()),
			sort_keys: SortKeys::new(locale_tag)?,
			bodies: Arc::default(),
		})
	}

	pub fn plan(&self, folder_path: &str, scanned: &[ScannedFile]) -> Result<ReconcilePlan> {
		let existing = self.open()?.metas(folder_path)?;
		Ok(reconcile::plan(&existing, scanned))
	}

	pub fn remove(&self, folder_path: &str, filenames: &[String]) -> Result<()> {
		self.open()?
			.write(folder_path, &[], filenames, &self.sort_keys)
	}

	pub fn write(&self, folder_path: &str, inputs: Vec<NoteInput>) -> Result<BatchStats> {
		let parse_start = Instant::now();

		let notes: Vec<IndexedNote> = inputs
			.into_par_iter()
			.map(|input| {
				let parsed = parse_note(&input.text);
				IndexedNote { input, parsed }
			})
			.collect();

		let parse_ms = elapsed_ms(parse_start);
		let write_start = Instant::now();

		self.open()?
			.write(folder_path, &notes, &[], &self.sort_keys)?;

		Ok(BatchStats {
			notes: count_u32(notes.len()),
			parse_ms,
			write_ms: elapsed_ms(write_start),
		})
	}

	pub fn indexed_notes(&self) -> Result<IndexedNotes> {
		self.open()?.indexed_notes()
	}

	pub fn query(&self, statement: &str, params: &[Value]) -> Result<QueryResult> {
		self.open()?.query(statement, params)
	}

	pub fn search(
		&self,
		mut request: SearchRequest,
		source: Arc<dyn NoteReader>,
	) -> Result<SearchSession> {
		let planned = search::plan(&request)?;
		let unindexed = std::mem::take(&mut request.unindexed);
		let index = self.open()?;
		let indexed = index.search_candidates(&planned.statement, &planned.params)?;
		let combined = search::combine(indexed, unindexed, request.sort, &self.sort_keys);
		let Combined {
			candidates,
			mut facets,
		} = combined;

		load_indexed_facets(&index, &candidates, &mut facets)?;

		Ok(SearchSession::new(
			request,
			planned.query,
			candidates,
			facets,
			source,
			self.bodies.clone(),
		))
	}

	pub fn warm(&self, folder_paths: &[String], source: Arc<dyn NoteReader>) -> Result<Warmup> {
		let (statement, params) = search::warm_statement(folder_paths);
		let candidates = self.open()?.search_candidates(&statement, &params)?;

		Ok(Warmup::new(candidates, source, self.bodies.clone()))
	}

	pub fn list_notes(&self, folder_paths: &[String]) -> Result<String> {
		self.open()?.list_notes(folder_paths)
	}

	pub fn backlink_candidates(
		&self,
		names: &[String],
		markdown_target: &str,
	) -> Result<Vec<NoteRef>> {
		self.open()?.backlink_candidates(names, markdown_target)
	}

	pub fn backlinks(
		&self,
		target_path: &str,
		overlay: &[LinkNote],
		reader: &dyn NoteReader,
	) -> Result<Vec<String>> {
		let index = self.open()?;
		let loaded = index.link_notes()?;
		let (mut notes, mut folders) = (loaded.notes, loaded.folders);

		apply_overlay(&mut notes, &mut folders, overlay);

		let names = notes
			.iter()
			.find(|note| note.path == target_path)
			.map(link_names)
			.unwrap_or_default();
		let mut paths: Vec<String> = index
			.backlink_candidates(&names, target_path)?
			.into_iter()
			.map(|found| note_path(&found.folder_path, &found.filename))
			.chain(overlay.iter().map(|note| note.path.clone()))
			.filter(|path| path != target_path)
			.collect();

		paths.sort_unstable();
		paths.dedup();

		let files: Vec<NoteFile> = paths.iter().map(|path| note_file(path)).collect();
		let refs: Vec<&NoteFile> = files.iter().collect();
		let texts = reader.read(&refs)?;
		let bodies: Vec<&str> = texts
			.iter()
			.map(|text| text.as_deref().map_or("", body_of))
			.collect();
		let candidates: Vec<LinkCandidate<'_>> = paths
			.iter()
			.zip(&bodies)
			.map(|(path, body)| LinkCandidate { path, body })
			.collect();

		Ok(
			find_backlinks(target_path, &NoteIndex::new(&notes), &folders, &candidates)
				.into_iter()
				.map(str::to_string)
				.collect(),
		)
	}

	pub fn mention_candidates(&self, terms: &[String]) -> Result<Option<Vec<NoteRef>>> {
		self.open()?.mention_candidates(terms)
	}

	pub fn delete_folder(&self, folder_path: &str) -> Result<()> {
		self.open()?.delete_folder(folder_path)
	}

	pub fn mark_stale(&self, folder_path: &str, limit: u32) -> Result<usize> {
		self.open()?.mark_stale(folder_path, limit)
	}

	pub fn rename_folder_index(&self, folder_path: &str, new_name: &str) -> Result<()> {
		self.open()?.rename_folder(folder_path, new_name)
	}

	fn open(&self) -> Result<Lease<'_>> {
		self.pool.lease()
	}
}

fn elapsed_ms(start: Instant) -> u64 {
	millis_u64(start.elapsed())
}

fn load_indexed_facets(index: &Index, candidates: &[Candidate], facets: &mut Facets) -> Result<()> {
	let note_ids: Vec<i64> = candidates
		.iter()
		.map(|candidate| candidate.note_id)
		.filter(|note_id| *note_id > 0)
		.collect();

	for chunk in note_ids.chunks(FACET_CHUNK) {
		let part = index.facets(chunk)?;

		facets.tags.extend(part.tags);
		facets.properties.extend(part.properties);
	}

	Ok(())
}

fn note_file(path: &str) -> NoteFile {
	let (folder_path, filename) = path.rsplit_once(NOTE_PATH_SEPARATOR).unwrap_or(("", path));

	NoteFile {
		folder_path: folder_path.to_string(),
		filename: filename.to_string(),
		modified: 0,
		size: 0,
	}
}
