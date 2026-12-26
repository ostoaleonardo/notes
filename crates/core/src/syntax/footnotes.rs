use super::constants::{BACKSLASH, BACKTICK, DEFINITION_MARKER_MAX_INDENT, FOOTNOTE_OPEN, SPACE};
use super::patterns::{FOOTNOTE_DEFINITION, FOOTNOTE_REFERENCE};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Footnote {
	pub label: String,
	pub references: usize,
	pub first_block: usize,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct FootnoteUse {
	pub footnote: usize,
	pub before: usize,
}

pub struct Candidate {
	pub block: usize,
	pub label: String,
}

pub fn definition_label(line: &str) -> Option<&str> {
	if !line.contains(FOOTNOTE_OPEN) {
		return None;
	}

	FOOTNOTE_DEFINITION
		.captures(line)
		.and_then(|captures| captures.get(1))
		.map(|label| label.as_str())
}

fn code_spans(line: &str) -> Vec<(usize, usize)> {
	let bytes = line.as_bytes();
	let mut spans = Vec::new();
	let mut cursor = 0;

	while cursor < bytes.len() {
		if bytes[cursor] != BACKTICK {
			cursor += 1;
			continue;
		}

		let run = bytes[cursor..]
			.iter()
			.take_while(|byte| **byte == BACKTICK)
			.count();
		let after = cursor + run;
		let closing = closing_run(bytes, after, run);

		match closing {
			Some(end) => {
				spans.push((cursor, end));
				cursor = end;
			}
			None => cursor = after,
		}
	}

	spans
}

fn closing_run(bytes: &[u8], from: usize, length: usize) -> Option<usize> {
	let mut cursor = from;

	while cursor < bytes.len() {
		if bytes[cursor] != BACKTICK {
			cursor += 1;
			continue;
		}

		let run = bytes[cursor..]
			.iter()
			.take_while(|byte| **byte == BACKTICK)
			.count();

		if run == length {
			return Some(cursor + run);
		}

		cursor += run;
	}

	None
}

fn is_escaped(line: &str, position: usize) -> bool {
	line[..position]
		.chars()
		.rev()
		.take_while(|character| *character == BACKSLASH)
		.count()
		% 2
		== 1
}

fn is_definition_marker(line: &str, start: usize, end: usize) -> bool {
	let indent = line.len() - line.trim_start_matches(char::from(SPACE)).len();

	start == indent && indent <= DEFINITION_MARKER_MAX_INDENT && line[end..].starts_with(':')
}

pub fn references_in(line: &str) -> Vec<&str> {
	if !line.contains(FOOTNOTE_OPEN) {
		return Vec::new();
	}

	let spans = code_spans(line);

	FOOTNOTE_REFERENCE
		.captures_iter(line)
		.filter_map(|captures| {
			let whole = captures.get(0)?;
			let inside_code = spans
				.iter()
				.any(|(from, to)| whole.start() >= *from && whole.start() < *to);

			if inside_code
				|| is_escaped(line, whole.start())
				|| is_definition_marker(line, whole.start(), whole.end())
			{
				return None;
			}

			captures.get(1).map(|label| label.as_str())
		})
		.collect()
}

pub fn number(
	candidates: Vec<Candidate>,
	defined: &HashSet<String>,
	block_count: usize,
) -> (Vec<Footnote>, Vec<Vec<FootnoteUse>>) {
	let mut footnotes: Vec<Footnote> = Vec::new();
	let mut ids: HashMap<String, usize> = HashMap::new();
	let mut uses: Vec<Vec<FootnoteUse>> = vec![Vec::new(); block_count];
	let mut seen_in_block: HashSet<(usize, usize)> = HashSet::new();

	for candidate in candidates {
		if !defined.contains(&candidate.label) {
			continue;
		}

		let id = *ids.entry(candidate.label.clone()).or_insert_with(|| {
			footnotes.push(Footnote {
				label: candidate.label.clone(),
				references: 0,
				first_block: candidate.block,
			});
			footnotes.len() - 1
		});

		if seen_in_block.insert((candidate.block, id)) {
			uses[candidate.block].push(FootnoteUse {
				footnote: id,
				before: footnotes[id].references,
			});
		}

		footnotes[id].references += 1;
	}

	(footnotes, uses)
}
