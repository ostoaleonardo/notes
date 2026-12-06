mod constants;

use crate::versions::{Hunk, build_line_delta};
use constants::LINE_SEPARATOR;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NoteParts {
	pub body: String,
	pub tags: Vec<String>,
	pub properties_json: String,
	pub raw_frontmatter: Option<String>,
	pub invalid_frontmatter: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TextMerge {
	pub text: String,
	pub lost: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct NoteMerge {
	pub parts: NoteParts,
	pub lost_text: bool,
}

fn same_text(a: &str, b: &str) -> bool {
	a.trim() == b.trim()
}

fn overlaps(a: &Hunk, b: &Hunk) -> bool {
	a.at == b.at || (a.at < b.at + b.remove && b.at < a.at + a.remove)
}

fn combine(base: &str, mine: &[Hunk], theirs: &[Hunk]) -> Option<String> {
	let lines: Vec<&str> = base.split(LINE_SEPARATOR).collect();
	let mut output: Vec<&str> = Vec::with_capacity(lines.len());
	let (mut left, mut right) = (0, 0);
	let mut position = 0;

	while left < mine.len() || right < theirs.len() {
		let hunk = match (mine.get(left), theirs.get(right)) {
			(Some(a), Some(b)) if overlaps(a, b) => {
				if a != b {
					return None;
				}

				left += 1;
				right += 1;
				a
			}
			(Some(a), Some(b)) if a.at < b.at => {
				left += 1;
				a
			}
			(Some(a), None) => {
				left += 1;
				a
			}
			(_, Some(b)) => {
				right += 1;
				b
			}
			(None, None) => break,
		};

		output.extend(&lines[position..hunk.at.min(lines.len())]);
		output.extend(hunk.insert.iter().map(String::as_str));
		position = hunk.at + hunk.remove;
	}

	output.extend(&lines[position.min(lines.len())..]);

	Some(output.join(&LINE_SEPARATOR.to_string()))
}

pub fn merge_text(base: &str, mine: &str, theirs: &str) -> TextMerge {
	let keep = |text: &str, lost: bool| TextMerge {
		text: text.to_string(),
		lost,
	};

	if same_text(mine, base) {
		return keep(theirs, false);
	}

	if same_text(theirs, base) || same_text(mine, theirs) {
		return keep(mine, false);
	}

	match combine(
		base,
		&build_line_delta(base, mine),
		&build_line_delta(base, theirs),
	) {
		Some(text) => TextMerge { text, lost: false },
		None => keep(mine, true),
	}
}

fn pick_changed<T: Clone + PartialEq>(base: &T, mine: &T, theirs: &T) -> T {
	if mine == base {
		theirs.clone()
	} else {
		mine.clone()
	}
}

pub fn merge_note(base: &NoteParts, mine: &NoteParts, theirs: &NoteParts) -> NoteMerge {
	let body = merge_text(&base.body, &mine.body, &theirs.body);

	NoteMerge {
		parts: NoteParts {
			body: body.text,
			tags: pick_changed(&base.tags, &mine.tags, &theirs.tags),
			properties_json: pick_changed(
				&base.properties_json,
				&mine.properties_json,
				&theirs.properties_json,
			),
			raw_frontmatter: pick_changed(
				&base.raw_frontmatter,
				&mine.raw_frontmatter,
				&theirs.raw_frontmatter,
			),
			invalid_frontmatter: pick_changed(
				&base.invalid_frontmatter,
				&mine.invalid_frontmatter,
				&theirs.invalid_frontmatter,
			),
		},
		lost_text: body.lost,
	}
}
