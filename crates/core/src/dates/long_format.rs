use super::Locale;
use super::constants::{ESCAPE_CLOSE, ESCAPE_OPEN, LONG_FORMAT_KEYS, MAX_LONG_FORMAT_PASSES};

fn expand_once(pattern: &str, locale: &Locale) -> Option<String> {
	let mut expanded = String::with_capacity(pattern.len());
	let mut rest = pattern;
	let mut changed = false;

	while let Some(first) = rest.chars().next() {
		if first == ESCAPE_OPEN
			&& let Some(close) = rest.find(ESCAPE_CLOSE)
		{
			let end = close + ESCAPE_CLOSE.len_utf8();

			expanded.push_str(&rest[..end]);
			rest = &rest[end..];
			continue;
		}

		let found = LONG_FORMAT_KEYS
			.iter()
			.position(|key| rest.starts_with(key));

		match found {
			Some(index) => {
				expanded.push_str(locale.long_formats[index]);
				rest = &rest[LONG_FORMAT_KEYS[index].len()..];
				changed = true;
			}
			None => {
				expanded.push(first);
				rest = &rest[first.len_utf8()..];
			}
		}
	}

	changed.then_some(expanded)
}

pub(super) fn expand_format(pattern: &str, locale: &Locale) -> String {
	let mut current = pattern.to_string();

	for _ in 0..MAX_LONG_FORMAT_PASSES {
		match expand_once(&current, locale) {
			Some(next) => current = next,
			None => break,
		}
	}

	current
}
