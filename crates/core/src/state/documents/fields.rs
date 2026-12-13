use serde_json::{Map, Value};

pub fn object(value: Value) -> Map<String, Value> {
	match value {
		Value::Object(map) => map,
		_ => Map::new(),
	}
}

pub fn array(value: Option<Value>) -> Vec<Value> {
	match value {
		Some(Value::Array(values)) => values,
		_ => Vec::new(),
	}
}

pub fn text(value: Option<Value>) -> Option<String> {
	match value {
		Some(Value::String(text)) => Some(text),
		_ => None,
	}
}

pub fn texts(value: Option<Value>) -> Vec<String> {
	array(value)
		.into_iter()
		.filter_map(|value| text(Some(value)))
		.collect()
}

pub fn one_of(value: Option<Value>, allowed: &[&str], fallback: &str) -> String {
	text(value)
		.filter(|text| allowed.contains(&text.as_str()))
		.unwrap_or_else(|| fallback.to_string())
}

pub fn is_true(value: Option<&Value>) -> bool {
	value == Some(&Value::Bool(true))
}

pub fn push_front(values: &mut Vec<String>, value: String, limit: usize) {
	values.retain(|entry| *entry != value);
	values.insert(0, value);
	values.truncate(limit);
}

pub fn assign_allowed(target: &mut String, value: Option<String>, allowed: &[&str]) {
	if let Some(value) = value.filter(|value| allowed.contains(&value.as_str())) {
		*target = value;
	}
}

pub fn assign<T>(target: &mut T, value: Option<T>) {
	if let Some(value) = value {
		*target = value;
	}
}
