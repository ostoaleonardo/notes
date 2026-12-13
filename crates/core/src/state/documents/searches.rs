use super::StateDocument;
use super::fields::{array, is_true, object, one_of, text, texts};
use crate::state::constants::{
	DEFAULT_NOTE_SORT, NOTE_SORTS, SEARCHES_FILE, SEARCHES_MATCH_CASE_FIELD,
	SEARCHES_MORE_CONTEXT_FIELD, SEARCHES_QUERY_FIELD, SEARCHES_RECENT_FIELD, SEARCHES_SAVED_FIELD,
	SEARCHES_SORT_FIELD,
};
use serde_json::{Map, Value};

pub struct SavedSearch {
	pub query: String,
	pub match_case: bool,
}

pub struct Searches {
	pub sort: String,
	pub match_case: bool,
	pub more_context: bool,
	pub saved: Vec<SavedSearch>,
	pub recent: Vec<String>,
	pub rest: Map<String, Value>,
}

impl SavedSearch {
	fn parse(value: Value) -> Option<Self> {
		let mut entry = object(value);
		let match_case = is_true(entry.get(SEARCHES_MATCH_CASE_FIELD));

		Some(Self {
			query: text(entry.remove(SEARCHES_QUERY_FIELD))?,
			match_case,
		})
	}

	fn into_value(self) -> Value {
		let mut entry = Map::new();

		entry.insert(SEARCHES_QUERY_FIELD.to_string(), self.query.into());
		entry.insert(
			SEARCHES_MATCH_CASE_FIELD.to_string(),
			self.match_case.into(),
		);

		Value::Object(entry)
	}
}

impl StateDocument for Searches {
	const NAME: &'static str = SEARCHES_FILE;

	fn parse(value: Value) -> Self {
		let mut rest = object(value);

		Self {
			sort: one_of(
				rest.remove(SEARCHES_SORT_FIELD),
				&NOTE_SORTS,
				DEFAULT_NOTE_SORT,
			),
			match_case: is_true(rest.remove(SEARCHES_MATCH_CASE_FIELD).as_ref()),
			more_context: is_true(rest.remove(SEARCHES_MORE_CONTEXT_FIELD).as_ref()),
			saved: array(rest.remove(SEARCHES_SAVED_FIELD))
				.into_iter()
				.filter_map(SavedSearch::parse)
				.collect(),
			recent: texts(rest.remove(SEARCHES_RECENT_FIELD)),
			rest,
		}
	}

	fn into_value(self) -> Value {
		let saved: Vec<Value> = self
			.saved
			.into_iter()
			.map(SavedSearch::into_value)
			.collect();
		let mut document = self.rest;

		document.insert(SEARCHES_SORT_FIELD.to_string(), self.sort.into());
		document.insert(
			SEARCHES_MATCH_CASE_FIELD.to_string(),
			self.match_case.into(),
		);
		document.insert(
			SEARCHES_MORE_CONTEXT_FIELD.to_string(),
			self.more_context.into(),
		);
		document.insert(SEARCHES_SAVED_FIELD.to_string(), saved.into());
		document.insert(SEARCHES_RECENT_FIELD.to_string(), self.recent.into());

		Value::Object(document)
	}
}
