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
