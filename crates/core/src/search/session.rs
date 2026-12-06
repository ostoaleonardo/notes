use super::Query;
use super::cache::BodyCache;
use super::evaluate::NoteView;
use super::prefilter::{Sort, candidates_sql, requirement_of};
use super::query::Node;
use super::unindexed::UnindexedNote;
use crate::error::Result;
use crate::index::{Candidate, Facets};
use crate::model::{NoteFile, NoteRef, note_path};
use crate::source::NoteReader;
use rayon::prelude::*;
use serde::Deserialize;
use serde_json::Map;
use std::collections::HashSet;
use std::sync::Arc;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchRequest {
	pub query: Node,
	pub sort: Sort,
	pub folder_paths: Vec<String>,
	pub pinned: HashSet<String>,
	pub match_case: bool,
	#[serde(default)]
	pub unindexed: Vec<UnindexedNote>,
}

pub struct SearchStep {
	pub matches: Vec<NoteRef>,
	pub done: bool,
	pub scanned: usize,
	pub total: usize,
}

pub struct SearchSession {
	source: Arc<dyn NoteReader>,
	cache: Arc<BodyCache>,
	query: Query,
	candidates: Vec<Candidate>,
	facets: Facets,
	pinned: HashSet<String>,
	match_case: bool,
	position: Mutex<usize>,
	cancelled: AtomicBool,
}

pub struct Plan {
	pub statement: String,
	pub params: Vec<String>,
	pub query: Query,
}

pub fn plan(request: &SearchRequest) -> Result<Plan> {
	let query = Query::compile(&request.query)?;
	let tree = requirement_of(&request.query, &request.folder_paths);
	let statement = candidates_sql(tree.as_ref(), &request.folder_paths, request.sort);

	Ok(Plan {
		statement: statement.sql,
		params: statement.params,
		query,
	})
}

impl SearchSession {
	pub fn new(
		request: SearchRequest,
		query: Query,
		candidates: Vec<Candidate>,
		facets: Facets,
		source: Arc<dyn NoteReader>,
		cache: Arc<BodyCache>,
	) -> Self {
		Self {
			source,
			cache,
			query,
			candidates,
			facets,
			pinned: request.pinned,
			match_case: request.match_case,
			position: Mutex::new(0),
			cancelled: AtomicBool::new(false),
		}
	}

	pub fn cancel(&self) {
		self.cancelled.store(true, Ordering::Relaxed);
	}

	pub fn total(&self) -> usize {
		self.candidates.len()
	}

	pub fn step(&self, size: usize) -> Result<SearchStep> {
		let mut position = self
			.position
			.lock()
			.unwrap_or_else(|poisoned| poisoned.into_inner());
		let start = *position;
		let end = (start + size).min(self.candidates.len());

		if self.cancelled.load(Ordering::Relaxed) || start >= end {
			return Ok(SearchStep {
				matches: Vec::new(),
				done: true,
				scanned: start.min(self.candidates.len()),
				total: self.candidates.len(),
			});
		}

		let batch = &self.candidates[start..end];
		let files: Vec<NoteFile> = batch
			.iter()
			.map(|candidate| NoteFile {
				folder_path: candidate.folder_path.clone(),
				filename: candidate.filename.clone(),
				modified: candidate.modified,
				size: candidate.size,
			})
			.collect();
		let contents = self.cache.load(self.source.as_ref(), &files)?;

		*position = end;

		let matches = batch
			.par_iter()
			.zip(contents.par_iter())
			.filter_map(|(candidate, content)| {
				let content = content.as_deref()?;

				self.matches(candidate, content).then(|| NoteRef {
					folder_path: candidate.folder_path.clone(),
					filename: candidate.filename.clone(),
				})
			})
			.collect();

		Ok(SearchStep {
			matches,
			done: end >= self.candidates.len(),
			scanned: end,
			total: self.candidates.len(),
		})
	}

	fn matches(&self, candidate: &Candidate, content: &str) -> bool {
		let empty_properties = Map::new();
		let tags: &[String] = self
			.facets
			.tags
			.get(&candidate.note_id)
			.map_or(&[], Vec::as_slice);
		let folder = Some(candidate.folder_path.as_str());
		let path = note_path(&candidate.folder_path, &candidate.filename);
		self.query.matches(
			&NoteView {
				title: &candidate.title,
				filename: &candidate.filename,
				folder,
				content,
				tags,
				properties: self
					.facets
					.properties
					.get(&candidate.note_id)
					.unwrap_or(&empty_properties),
				pinned: self.pinned.contains(&path),
			},
			self.match_case,
		)
	}
}
