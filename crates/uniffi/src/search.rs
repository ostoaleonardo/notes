use crate::Engine;
use crate::records::EngineError;
use crate::source::{ForeignReader, NoteReader};
use engine::engine::Engine as CoreEngine;
use engine::error::Error as CoreError;
use engine::search::{Highlighter, SearchRequest, SearchSession, Warmup};
use std::sync::{Arc, Mutex};

#[derive(uniffi::Record)]
pub struct SearchStepReport {
	pub folder_paths: Vec<String>,
	pub filenames: Vec<String>,
	pub done: bool,
	pub scanned: u64,
	pub total: u64,
}

#[derive(uniffi::Object)]
pub struct SearchHandle {
	inner: SearchSession,
}

#[uniffi::export]
impl SearchHandle {
	pub fn step(&self, size: u32) -> Result<SearchStepReport, EngineError> {
		let step = self.inner.step(size as usize)?;
		let (folder_paths, filenames) = step
			.matches
			.into_iter()
			.map(|note| (note.folder_path, note.filename))
			.unzip();

		Ok(SearchStepReport {
			folder_paths,
			filenames,
			done: step.done,
			scanned: step.scanned as u64,
			total: step.total as u64,
		})
	}

	pub fn cancel(&self) {
		self.inner.cancel();
	}

	pub fn total(&self) -> u64 {
		self.inner.total() as u64
	}
}

pub fn open(
	engine: &CoreEngine,
	request_json: String,
	reader: Arc<dyn NoteReader>,
) -> Result<Arc<SearchHandle>, EngineError> {
	let request: SearchRequest = serde_json::from_str(&request_json)
		.map_err(|error| CoreError::InvalidQuery(error.to_string()))?;
	let inner = engine.search(request, Arc::new(ForeignReader::new(reader)))?;

	Ok(Arc::new(SearchHandle { inner }))
}

#[derive(uniffi::Object)]
pub struct WarmHandle {
	inner: Warmup,
}

#[uniffi::export]
impl WarmHandle {
	pub fn step(&self, size: u32) -> Result<bool, EngineError> {
		Ok(self.inner.step(size as usize)?)
	}

	pub fn cancel(&self) {
		self.inner.cancel();
	}
}

pub fn warm(
	engine: &CoreEngine,
	folder_paths: Vec<String>,
	reader: Arc<dyn NoteReader>,
) -> Result<Arc<WarmHandle>, EngineError> {
	let inner = engine.warm(&folder_paths, Arc::new(ForeignReader::new(reader)))?;

	Ok(Arc::new(WarmHandle { inner }))
}

#[uniffi::export]
impl Engine {
	pub fn search(
		&self,
		request_json: String,
		reader: Arc<dyn NoteReader>,
	) -> Result<Arc<SearchHandle>, EngineError> {
		open(&self.inner, request_json, reader)
	}

	pub fn warm(
		&self,
		folder_paths: Vec<String>,
		reader: Arc<dyn NoteReader>,
	) -> Result<Arc<WarmHandle>, EngineError> {
		warm(&self.inner, folder_paths, reader)
	}
}

#[uniffi::export]
pub fn parse_search_query(source: String) -> String {
	engine::search::parse_query(&source).to_string()
}

const HIGHLIGHTER_CACHE_SIZE: usize = 8;

type HighlighterKey = (String, bool);

static HIGHLIGHTERS: Mutex<Vec<(HighlighterKey, Arc<Highlighter>)>> = Mutex::new(Vec::new());

fn highlighter_for(query: String, match_case: bool) -> Arc<Highlighter> {
	let key = (query, match_case);
	let mut cache = HIGHLIGHTERS
		.lock()
		.unwrap_or_else(|poisoned| poisoned.into_inner());

	if let Some(position) = cache.iter().position(|(cached, _)| *cached == key) {
		let entry = cache.remove(position);
		let found = Arc::clone(&entry.1);

		cache.push(entry);

		return found;
	}

	let created = Arc::new(Highlighter::new(&key.0, key.1));

	if cache.len() >= HIGHLIGHTER_CACHE_SIZE {
		cache.remove(0);
	}

	cache.push((key, Arc::clone(&created)));

	created
}

#[uniffi::export]
pub fn search_snippets(query: String, match_case: bool, content: String, limit: u32) -> String {
	let snippets = highlighter_for(query, match_case).snippets(&content, limit as usize);

	serde_json::Value::Array(
		snippets
			.iter()
			.map(|snippet| serde_json::json!({ "text": snippet.text, "ranges": snippet.ranges }))
			.collect(),
	)
	.to_string()
}
