use super::constants::PATH_SEPARATOR;
use serde_json::Value;

pub fn rewrite_path(path: &str, from: &str, to: &str) -> String {
	if from.is_empty() {
		return path.to_string();
	}

	if path == from {
		return to.to_string();
	}

	match path
		.strip_prefix(from)
		.and_then(|rest| rest.strip_prefix(PATH_SEPARATOR))
	{
		Some(rest) => format!("{to}{PATH_SEPARATOR}{rest}"),
		None => path.to_string(),
	}
}

fn rewrite_text(value: &mut Value, from: &str, to: &str) -> bool {
	let Value::String(path) = value else {
		return false;
	};

	let next = rewrite_path(path, from, to);

	if next == *path {
		return false;
	}

	*path = next;

	true
}

fn rewrite_each<'a>(values: impl Iterator<Item = &'a mut Value>, from: &str, to: &str) -> bool {
	values.fold(false, |changed, value| {
		rewrite_text(value, from, to) | changed
	})
}

fn dedupe(values: &mut Vec<Value>) {
	let mut seen: Vec<Value> = Vec::with_capacity(values.len());

	values.retain(|value| {
		if seen.contains(value) {
			return false;
		}

		seen.push(value.clone());

		true
	});
}

pub fn rewrite_text_field(document: &mut Value, key: &str, from: &str, to: &str) -> bool {
	document
		.get_mut(key)
		.is_some_and(|value| rewrite_text(value, from, to))
}

pub fn rewrite_list_field(document: &mut Value, key: &str, from: &str, to: &str) -> bool {
	let Some(Value::Array(values)) = document.get_mut(key) else {
		return false;
	};

	let changed = rewrite_each(values.iter_mut(), from, to);

	if changed {
		dedupe(values);
	}

	changed
}

pub fn rewrite_item_paths(document: &mut Value, key: &str, from: &str, to: &str) -> bool {
	let Value::Array(items) = document else {
		return false;
	};

	rewrite_each(
		items.iter_mut().filter_map(|item| item.get_mut(key)),
		from,
		to,
	)
}
