use super::fields::{
	array, assign, assign_allowed, is_true, object, one_of, push_front, text, texts,
};
use super::{StateActions, StateDocument};
use crate::state::constants::{
	DEFAULT_NOTE_SORT, NOTE_SORTS, RECENT_SEARCHES_LIMIT, SEARCHES_FILE, SEARCHES_MATCH_CASE_FIELD,
	SEARCHES_MORE_CONTEXT_FIELD, SEARCHES_QUERY_FIELD, SEARCHES_RECENT_FIELD, SEARCHES_SAVED_FIELD,
	SEARCHES_SORT_FIELD,
};
use serde::Deserialize;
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

#[derive(Deserialize)]
#[serde(
	tag = "type",
	rename_all = "camelCase",
	rename_all_fields = "camelCase"
)]
pub enum SearchesAction {
	ToggleSaved {
		query: String,
		match_case: bool,
	},
	RemoveSaved {
		query: String,
	},
	RegisterRecent {
		query: String,
	},
	RemoveRecent {
		query: String,
	},
	Set {
		sort: Option<String>,
		match_case: Option<bool>,
		more_context: Option<bool>,
	},
}

impl Searches {
	fn toggle_saved(&mut self, query: &str, match_case: bool) {
		let query = query.trim();

		if query.is_empty() {
			return;
		}

		let count = self.saved.len();

		self.saved.retain(|entry| entry.query != query);

		if self.saved.len() == count {
			self.saved.insert(
				0,
				SavedSearch {
					query: query.to_string(),
					match_case,
				},
			);
		}
	}
}

impl StateActions for Searches {
	type Action = SearchesAction;

	fn apply(&mut self, action: Self::Action) {
		match action {
			SearchesAction::ToggleSaved { query, match_case } => {
				self.toggle_saved(&query, match_case);
			}
			SearchesAction::RemoveSaved { query } => {
				self.saved.retain(|entry| entry.query != query);
			}
			SearchesAction::RegisterRecent { query } => {
				if !query.is_empty() {
					push_front(&mut self.recent, query, RECENT_SEARCHES_LIMIT);
				}
			}
			SearchesAction::RemoveRecent { query } => self.recent.retain(|entry| *entry != query),
			SearchesAction::Set {
				sort,
				match_case,
				more_context,
			} => {
				assign_allowed(&mut self.sort, sort, &NOTE_SORTS);
				assign(&mut self.match_case, match_case);
				assign(&mut self.more_context, more_context);
			}
		}
	}
}
