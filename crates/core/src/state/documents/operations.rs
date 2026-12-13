use super::{DailyNotes, Drawer, Pinned, Recents, Searches, StateActions, StateDocument};
use crate::error::{Error, Result};
use crate::state::invalid_json;
use serde_json::Value;

fn value(json: &str) -> Result<Value> {
	serde_json::from_str(json).map_err(|_| invalid_json())
}

fn normalized<T: StateDocument>(document: Value) -> Value {
	T::parse(document).into_value()
}

fn applied<T: StateActions>(document: Value, action: &str) -> Result<Option<String>> {
	let action = serde_json::from_str::<T::Action>(action).map_err(|_| invalid_json())?;
	let current = normalized::<T>(document);
	let mut next = T::parse(current.clone());

	next.apply(action);

	let next = next.into_value();

	Ok((next != current).then(|| next.to_string()))
}

pub fn normalize(name: &str, json: &str) -> Result<String> {
	let document = value(json)?;

	let normalized = match name {
		Pinned::NAME => normalized::<Pinned>(document),
		Recents::NAME => normalized::<Recents>(document),
		Drawer::NAME => normalized::<Drawer>(document),
		Searches::NAME => normalized::<Searches>(document),
		DailyNotes::NAME => normalized::<DailyNotes>(document),
		_ => return Err(Error::InvalidName(name.to_string())),
	};

	Ok(normalized.to_string())
}

pub fn apply(name: &str, json: &str, action: &str) -> Result<Option<String>> {
	let document = value(json)?;

	match name {
		Pinned::NAME => applied::<Pinned>(document, action),
		Recents::NAME => applied::<Recents>(document, action),
		Drawer::NAME => applied::<Drawer>(document, action),
		Searches::NAME => applied::<Searches>(document, action),
		DailyNotes::NAME => applied::<DailyNotes>(document, action),
		_ => Err(Error::InvalidName(name.to_string())),
	}
}
