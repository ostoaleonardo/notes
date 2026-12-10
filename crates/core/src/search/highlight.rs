use super::constants::{
	HIGHLIGHT_SCOPED_OPERATORS, OPERATOR_IGNORE_CASE, OPERATOR_MATCH_CASE, SNIPPET_ELLIPSIS,
	SNIPPET_LEAD_LENGTH, SNIPPET_MAX_LENGTH,
};
use super::js_values::{is_js_whitespace, js_trim};
use super::parse::parse_query;
use super::text_pattern::{TextPattern, compile_pattern};
use serde_json::Value;

type Range = (usize, usize);

#[derive(Debug, PartialEq)]
pub struct Snippet {
	pub text: String,
	pub ranges: Vec<Range>,
}

enum Needle {
	Text { value: String, sensitive: bool },
	Pattern(Box<dyn TextPattern>),
}

pub struct Highlighter {
	needles: Vec<Needle>,
}

fn utf16_len(text: &str) -> usize {
	text.encode_utf16().count()
}

fn case_of(name: &str, sensitive: bool) -> bool {
	match name {
		OPERATOR_MATCH_CASE => true,
		OPERATOR_IGNORE_CASE => false,
		_ => sensitive,
	}
}

fn collect(node: &Value, needles: &mut Vec<Needle>, sensitive: bool) {
	match node["type"].as_str() {
		Some("and" | "or") => {
			for child in node["children"].as_array().into_iter().flatten() {
				collect(child, needles, sensitive);
			}
		}
		Some("text") => {
			let value = node["value"].as_str().unwrap_or_default();

			if !value.is_empty() {
				needles.push(Needle::Text {
					value: if sensitive {
						value.to_string()
					} else {
						value.to_lowercase()
					},
					sensitive,
				});
			}
		}
		Some("regex") => {
			let pattern = node["pattern"].as_str().unwrap_or_default();

			if let Ok(compiled) = compile_pattern(pattern, !sensitive) {
				needles.push(Needle::Pattern(compiled));
			}
		}
		Some("filter") if !node["argument"].is_null() => {
			let name = node["name"].as_str().unwrap_or_default();

			if HIGHLIGHT_SCOPED_OPERATORS.contains(&name) {
				collect(&node["argument"], needles, case_of(name, sensitive));
			}
		}
		_ => {}
	}
}

fn merge(ranges: Vec<Range>) -> Vec<Range> {
	let mut merged: Vec<Range> = Vec::new();

	for range in ranges {
		match merged.last_mut() {
			Some(last) if range.0 <= last.1 => last.1 = last.1.max(range.1),
			_ => merged.push(range),
		}
	}

	merged
}

fn clip(line: &str, ranges: &[Range]) -> Snippet {
	let trimmed = js_trim(line);
	let lead = line.len() - line.trim_start_matches(is_js_whitespace).len();
	let offset = utf16_len(&line[..lead]);
	let units: Vec<u16> = trimmed.encode_utf16().collect();
	let length = units.len();

	let shifted: Vec<Range> = ranges
		.iter()
		.map(|&(start, end)| {
			(
				start.saturating_sub(offset),
				end.saturating_sub(offset).min(length),
			)
		})
		.filter(|&(start, end)| end > start)
		.collect();

	if length <= SNIPPET_MAX_LENGTH {
		return Snippet {
			text: trimmed.to_string(),
			ranges: shifted,
		};
	}

	let first = shifted.first().map_or(0, |range| range.0);
	let from = first.saturating_sub(SNIPPET_LEAD_LENGTH);
	let to = length.min(from + SNIPPET_MAX_LENGTH);
	let prefix = if from > 0 { SNIPPET_ELLIPSIS } else { "" };
	let suffix = if to < length { SNIPPET_ELLIPSIS } else { "" };
	let shift = utf16_len(prefix);

	let moved = shifted
		.into_iter()
		.filter(|&(start, end)| start >= from && end <= to)
		.map(|(start, end)| (start - from + shift, end - from + shift))
		.collect();

	Snippet {
		text: format!(
			"{prefix}{}{suffix}",
			String::from_utf16_lossy(&units[from..to])
		),
		ranges: moved,
	}
}

impl Highlighter {
	pub fn new(query: &str, match_case: bool) -> Self {
		let mut needles = Vec::new();

		collect(&parse_query(query), &mut needles, match_case);

		Self { needles }
	}

	fn ranges_in(&self, line: &str) -> Vec<Range> {
		let mut lowered: Option<String> = None;
		let mut ranges = Vec::new();

		for needle in &self.needles {
			match needle {
				Needle::Text { value, sensitive } => {
					let source = if *sensitive {
						line
					} else {
						lowered.get_or_insert_with(|| line.to_lowercase())
					};
					let width = utf16_len(value);

					for (byte, _) in source.match_indices(value.as_str()) {
						let start = utf16_len(&source[..byte]);

						ranges.push((start, start + width));
					}
				}
				Needle::Pattern(pattern) => {
					for (from, to) in pattern.find_all(line) {
						if to > from {
							ranges.push((utf16_len(&line[..from]), utf16_len(&line[..to])));
						}
					}
				}
			}
		}

		ranges.sort_by_key(|range| range.0);

		merge(ranges)
	}

	pub fn snippets(&self, content: &str, limit: usize) -> Vec<Snippet> {
		let mut snippets = Vec::new();

		if self.needles.is_empty() {
			return snippets;
		}

		for line in content.split('\n') {
			if snippets.len() >= limit {
				break;
			}

			let ranges = self.ranges_in(line);

			if !ranges.is_empty() && !js_trim(line).is_empty() {
				snippets.push(clip(line, &ranges));
			}
		}

		snippets
	}
}
