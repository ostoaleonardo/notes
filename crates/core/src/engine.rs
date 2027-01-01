use crate::attachments;
use crate::attachments::constants::kind;
use crate::change_cache::ChangeCache;
use crate::collation::SortKeys;
use crate::connections::ConnectionState;
use crate::constants::{FACET_CHUNK, NOTE_PATH_SEPARATOR};
use crate::convert::{count_u32, millis_u64};
use crate::error::Result;
use crate::index::{Candidate, Facets, Index};
use crate::links::{
	Candidate as LinkCandidate, LinkCatalog, LinkNote, Move, OutgoingLink, ResolvedLink,
	file_name_of, find_backlinks, find_file, find_mentions, link_names, mention_names,
	moves_folder_link, outgoing_links, retarget_body,
};
use crate::model::{
	BatchStats, FileRefSyntax, IndexedNote, IndexedNotes, LocalizedBody, NoteFile, NoteInput,
	NoteRef, QueryResult, ReconcilePlan, Retarget, ScannedFile, Value, note_path,
};
use crate::pool::{Lease, Pool};
use crate::reconcile;
use crate::search::{self, BodyCache, Combined, SearchRequest, SearchSession, Warmup};
use crate::source::NoteReader;
use crate::syntax::file_refs::locate;
use crate::syntax::{body_of, parse_note, replace_spans};
use rayon::prelude::*;
use std::collections::{BTreeMap, HashSet};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::Instant;

pub struct Engine {
	pub(crate) pool: Pool,
	pub(crate) sort_keys: SortKeys,
	bodies: Arc<BodyCache>,
	links: ChangeCache<LinkCatalog>,
	pub(crate) connections: Mutex<ConnectionState>,
}

impl Engine {
	pub fn new(database_path: impl Into<PathBuf>, locale_tag: &str) -> Result<Self> {
		Ok(Self {
			pool: Pool::new(database_path.into(), locale_tag.to_string()),
			sort_keys: SortKeys::new(locale_tag)?,
			bodies: Arc::default(),
			links: ChangeCache::default(),
			connections: Mutex::default(),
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

	pub fn refresh_attachments(&self, root_path: &str) -> Result<()> {
		let mut found: Vec<(String, String)> = attachments::list_entries(root_path)
			.into_iter()
			.filter(|entry| attachments::file_kind(&entry.filename).is_some())
			.map(|entry| (entry.folder, entry.filename))
			.collect();
		let mut paths: Vec<String> = found
			.iter()
			.map(|(folder, filename)| attachments::join_path(folder, filename))
			.collect();

		paths.sort();
		found.sort();

		if self.open()?.attachment_paths()? == paths {
			return Ok(());
		}

		self.open()?.replace_attachments(&found)
	}

	pub fn resolve_files(
		&self,
		root_path: &str,
		note_path: &str,
		references: &[String],
	) -> Result<Vec<Option<String>>> {
		let index = self.open()?;

		references
			.iter()
			.map(|reference| {
				let candidates = index.attachments_named(&file_name_of(reference))?;

				Ok(find_file(note_path, reference, &candidates)
					.map(|path| attachments::file_uri_in(root_path, path)))
			})
			.collect()
	}

	pub fn localize_images(
		&self,
		root_path: &str,
		note_path: &str,
		body: &str,
	) -> Result<LocalizedBody> {
		let index = self.open()?;
		let mut edits = Vec::new();
		let mut uris = Vec::new();

		for found in locate(body) {
			let is_image = found.embedded
				&& found.reference.syntax != FileRefSyntax::Wiki
				&& attachments::file_kind(&found.reference.name) == Some(kind::IMAGE);
			let Some(span) = found.span.filter(|_| is_image) else {
				continue;
			};
			let candidates = index.attachments_named(&file_name_of(&found.path))?;

			if let Some(path) = find_file(note_path, &found.path, &candidates) {
				let uri = attachments::file_uri_in(root_path, path);

				uris.push(uri.clone());
				edits.push((span, uri));
			}
		}

		Ok(LocalizedBody {
			text: replace_spans(body, edits).unwrap_or_else(|| body.to_string()),
			uris,
		})
	}

	pub fn plan_retargets(
		&self,
		root_path: &str,
		from: &str,
		to: &str,
		reader: &dyn NoteReader,
	) -> Result<Vec<Retarget>> {
		self.refresh_attachments(root_path)?;

		let change = Move { from, to };
		let index = self.open()?;
		let moved: HashSet<String> = index
			.attachment_paths()?
			.iter()
			.filter(|path| change.apply(path) != **path)
			.map(|path| file_name_of(path))
			.collect();
		let referrers: BTreeMap<String, i64> = index
			.file_referrers()?
			.into_iter()
			.filter(|found| change.apply(&found.path) != found.path || moved.contains(&found.name))
			.chain(
				index
					.folder_links()?
					.into_iter()
					.filter(|found| moves_folder_link(&found.name, &change)),
			)
			.map(|found| (found.path, found.modified))
			.collect();
		let paths: Vec<String> = referrers.keys().cloned().collect();

		let files: Vec<NoteFile> = paths.iter().map(|path| note_file(path)).collect();
		let texts = reader.read(&files.iter().collect::<Vec<_>>())?;
		let named = |name: &str| index.attachments_named(name).unwrap_or_default();

		Ok(paths
			.into_iter()
			.zip(texts)
			.filter_map(|(path, text)| {
				let text = text?;
				let body = body_of(&text);
				let next = retarget_body(body, &path, &change, &named)?;

				Some(Retarget {
					text: [&text[..text.len() - body.len()], &next].concat(),
					modified: referrers[&path],
					path: change.apply(&path),
				})
			})
			.collect())
	}

	pub(crate) fn created_of(&self, folder_path: &str, filename: &str) -> Result<Option<i64>> {
		self.open()?.created_of(folder_path, filename)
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
		let catalog = self.link_catalog(overlay)?;
		let index = self.open()?;
		let names = catalog
			.notes()
			.iter()
			.find(|note| note.path == target_path)
			.map(link_names)
			.unwrap_or_default();
		let refs = index.backlink_candidates(&names, target_path)?;
		let paths = candidate_paths(refs, overlay, target_path);
		let texts = read_bodies(reader, &paths)?;
		let candidates = candidates_of(&paths, &texts);

		Ok(find_backlinks(
			target_path,
			&catalog.index(),
			catalog.folders(),
			&candidates,
		)
		.into_iter()
		.map(str::to_string)
		.collect())
	}

	pub fn resolve_links(
		&self,
		overlay: &[LinkNote],
		self_path: Option<&str>,
		texts: &[String],
	) -> Result<Vec<ResolvedLink>> {
		let catalog = self.link_catalog(overlay)?;
		let resolver = catalog.index();

		Ok(texts
			.iter()
			.map(|text| {
				let found = resolver.resolve(text, catalog.folders(), self_path);

				ResolvedLink {
					path: found
						.note
						.map(|position| catalog.notes()[position].path.clone()),
					target: found.target,
					anchor: found.anchor,
				}
			})
			.collect())
	}

	pub fn outgoing_links(
		&self,
		content: &str,
		self_path: &str,
		overlay: &[LinkNote],
	) -> Result<Vec<OutgoingLink>> {
		let catalog = self.link_catalog(overlay)?;

		Ok(outgoing_links(
			content,
			self_path,
			&catalog.index(),
			catalog.folders(),
		))
	}

	pub fn mentions(
		&self,
		target_path: &str,
		overlay: &[LinkNote],
		reader: &dyn NoteReader,
	) -> Result<Vec<String>> {
		let catalog = self.link_catalog(overlay)?;
		let index = self.open()?;
		let names = catalog
			.notes()
			.iter()
			.find(|note| note.path == target_path)
			.map(mention_names)
			.unwrap_or_default();

		if names.is_empty() {
			return Ok(Vec::new());
		}

		let refs = match index.mention_candidates(&names)? {
			Some(found) => found,
			None => catalog
				.notes()
				.iter()
				.map(|note| note_ref(&note.path))
				.collect(),
		};
		let paths = candidate_paths(refs, overlay, target_path);
		let texts = read_bodies(reader, &paths)?;
		let candidates = candidates_of(&paths, &texts);
		let linking: HashSet<&str> = find_backlinks(
			target_path,
			&catalog.index(),
			catalog.folders(),
			&candidates,
		)
		.into_iter()
		.collect();

		Ok(find_mentions(target_path, &names, &linking, &candidates)
			.into_iter()
			.map(str::to_string)
			.collect())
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

	pub(crate) fn link_catalog(&self, overlay: &[LinkNote]) -> Result<Arc<LinkCatalog>> {
		let stored = self.links.get(self.pool.changes(), || {
			let loaded = self.open()?.link_notes()?;

			Ok(LinkCatalog::new(loaded.notes, loaded.folders))
		})?;

		if overlay.is_empty() {
			return Ok(stored);
		}

		Ok(Arc::new(stored.with_overlay(overlay)))
	}

	pub(crate) fn open(&self) -> Result<Lease<'_>> {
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

fn candidate_paths(refs: Vec<NoteRef>, overlay: &[LinkNote], target_path: &str) -> Vec<String> {
	let mut paths: Vec<String> = refs
		.into_iter()
		.map(|found| note_path(&found.folder_path, &found.filename))
		.chain(overlay.iter().map(|note| note.path.clone()))
		.filter(|path| path != target_path)
		.collect();

	paths.sort_unstable();
	paths.dedup();
	paths
}

pub(crate) fn read_bodies(reader: &dyn NoteReader, paths: &[String]) -> Result<Vec<String>> {
	let files: Vec<NoteFile> = paths.iter().map(|path| note_file(path)).collect();
	let refs: Vec<&NoteFile> = files.iter().collect();

	Ok(reader
		.read(&refs)?
		.into_iter()
		.map(|text| {
			text.as_deref()
				.map_or_else(String::new, |t| body_of(t).to_string())
		})
		.collect())
}

fn candidates_of<'a>(paths: &'a [String], bodies: &'a [String]) -> Vec<LinkCandidate<'a>> {
	paths
		.iter()
		.zip(bodies)
		.map(|(path, body)| LinkCandidate { path, body })
		.collect()
}

fn note_ref(path: &str) -> NoteRef {
	let (folder_path, filename) = path.rsplit_once(NOTE_PATH_SEPARATOR).unwrap_or(("", path));

	NoteRef {
		folder_path: folder_path.to_string(),
		filename: filename.to_string(),
	}
}
