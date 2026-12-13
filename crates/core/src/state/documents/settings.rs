use super::fields::object;
use super::{StateActions, StateDocument};
use serde::Deserialize;
use serde_json::{Map, Value, json};
use std::marker::PhantomData;

pub enum Allowed {
	Choice(&'static [&'static str], &'static str),
	Number(&'static [u64], u64),
	Toggle(bool),
	Text(&'static str),
}

pub struct Field {
	pub name: &'static str,
	pub allowed: Allowed,
}

pub trait SettingsSchema {
	const NAME: &'static str;
	const FIELDS: &'static [Field];
}

impl Field {
	pub const fn new(name: &'static str, allowed: Allowed) -> Self {
		Self { name, allowed }
	}

	fn accepts(&self, value: &Value) -> bool {
		match self.allowed {
			Allowed::Choice(values, _) => value.as_str().is_some_and(|text| values.contains(&text)),
			Allowed::Number(values, _) => values
				.iter()
				.any(|&number| value.as_f64() == Some(number as f64)),
			Allowed::Toggle(_) => value.is_boolean(),
			Allowed::Text(_) => value.is_string(),
		}
	}

	fn fallback(&self) -> Value {
		match self.allowed {
			Allowed::Choice(_, value) | Allowed::Text(value) => value.into(),
			Allowed::Number(_, value) => value.into(),
			Allowed::Toggle(value) => value.into(),
		}
	}

	pub(super) fn describe(&self) -> Value {
		match self.allowed {
			Allowed::Choice(values, _) => json!({ "values": values, "default": self.fallback() }),
			Allowed::Number(values, _) => json!({ "values": values, "default": self.fallback() }),
			Allowed::Toggle(_) | Allowed::Text(_) => json!({ "default": self.fallback() }),
		}
	}
}

pub struct Settings<S> {
	pub values: Map<String, Value>,
	pub rest: Map<String, Value>,
	schema: PhantomData<S>,
}

impl<S: SettingsSchema> StateDocument for Settings<S> {
	const NAME: &'static str = S::NAME;

	fn parse(value: Value) -> Self {
		let mut rest = object(value);
		let values = S::FIELDS
			.iter()
			.map(|field| {
				let value = rest
					.remove(field.name)
					.filter(|value| field.accepts(value))
					.unwrap_or_else(|| field.fallback());

				(field.name.to_string(), value)
			})
			.collect();

		Self {
			values,
			rest,
			schema: PhantomData,
		}
	}

	fn into_value(self) -> Value {
		let mut document = self.rest;

		document.extend(self.values);

		Value::Object(document)
	}
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum SettingsAction {
	Set { values: Map<String, Value> },
}

impl<S: SettingsSchema> StateActions for Settings<S> {
	type Action = SettingsAction;

	fn apply(&mut self, action: Self::Action) {
		let SettingsAction::Set { values } = action;

		for field in S::FIELDS {
			if let Some(value) = values.get(field.name).filter(|value| field.accepts(value)) {
				self.values.insert(field.name.to_string(), value.clone());
			}
		}
	}
}
