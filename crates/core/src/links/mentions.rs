use super::backlinks::Candidate;
use super::constants::{
	ALIAS_SEPARATOR, LINK_CLOSE, LINK_OPEN, MENTION_EXCLUDED_PREFIX, MENTION_EXISTING_LINKS,
	MENTION_FLAGS, MENTION_WORD_CHARS, REGEX_SPECIAL_CHARS,
};
use super::index::LinkNote;
use crate::syntax::code_segments;
use rayon::prelude::*;
use std::collections::HashSet;

pub struct MentionPattern(regress::Regex);

pub fn mention_names(note: &LinkNote) -> Vec<String> {
	let mut seen = HashSet::new();
	let mut names: Vec<String> = std::iter::once(&note.title)
		.chain(&note.aliases)
		.map(|name| name.trim().to_string())
		.filter(|name| !name.is_empty() && seen.insert(name.clone()))
		.collect();

	names.sort_by_key(|name| std::cmp::Reverse(name.encode_utf16().count()));
	names
}

fn escape(name: &str) -> String {
	name.chars()
		.flat_map(|c| {
			REGEX_SPECIAL_CHARS
				.contains(c)
				.then_some('\\')
				.into_iter()
				.chain(std::iter::once(c))
		})
		.collect()
}

impl MentionPattern {
	pub fn new(names: &[String]) -> Option<Self> {
		if names.is_empty() {
			return None;
		}

		let alternatives = names
			.iter()
			.map(|name| escape(name))
			.collect::<Vec<_>>()
			.join("|");
		let source = format!(
			"{MENTION_EXISTING_LINKS}|(?<![{MENTION_WORD_CHARS}{MENTION_EXCLUDED_PREFIX}])(?:{alternatives})(?![{MENTION_WORD_CHARS}])"
		);

		regress::Regex::with_flags(&source, MENTION_FLAGS)
			.ok()
			.map(Self)
	}

	pub fn is_mentioned_in(&self, text: &str) -> bool {
		outside_code(text).any(|chunk| {
			self.0
				.find_iter(chunk)
				.any(|found| !chunk[found.range()].starts_with('['))
		})
	}

	pub fn link(&self, text: &str, title: &str) -> String {
		let mut out = String::with_capacity(text.len());
		let mut cursor = 0;

		for (code_start, code_end) in code_ranges(text) {
			out.push_str(&self.link_chunk(&text[cursor..code_start], title));
			out.push_str(&text[code_start..code_end]);
			cursor = code_end;
		}

		out.push_str(&self.link_chunk(&text[cursor..], title));
		out
	}

	fn link_chunk(&self, chunk: &str, title: &str) -> String {
		let mut out = String::with_capacity(chunk.len());
		let mut cursor = 0;

		for found in self.0.find_iter(chunk) {
			let range = found.range();
			let matched = &chunk[range.clone()];
			out.push_str(&chunk[cursor..range.start]);

			if matched.starts_with('[') {
				out.push_str(matched);
			} else if matched == title {
				out.push_str(&format!("{LINK_OPEN}{matched}{LINK_CLOSE}"));
			} else {
				out.push_str(&format!(
					"{LINK_OPEN}{title}{ALIAS_SEPARATOR}{matched}{LINK_CLOSE}"
				));
			}

			cursor = range.end;
		}

		out.push_str(&chunk[cursor..]);
		out
	}
}

fn code_ranges(text: &str) -> Vec<(usize, usize)> {
	code_segments(text)
		.into_iter()
		.map(|range| (range.start, range.end))
		.collect()
}

fn outside_code(text: &str) -> impl Iterator<Item = &str> {
	let mut cursor = 0;
	let mut chunks = Vec::new();

	for (start, end) in code_ranges(text) {
		chunks.push(&text[cursor..start]);
		cursor = end;
	}

	chunks.push(&text[cursor..]);
	chunks.into_iter()
}

pub fn link_mentions(text: &str, note: &LinkNote) -> String {
	match MentionPattern::new(&mention_names(note)) {
		Some(pattern) => pattern.link(text, &note.title),
		None => text.to_string(),
	}
}

pub fn find_mentions<'a>(
	target_path: &str,
	names: &[String],
	linking: &HashSet<&str>,
	candidates: &[Candidate<'a>],
) -> Vec<&'a str> {
	let Some(pattern) = MentionPattern::new(names) else {
		return Vec::new();
	};

	candidates
		.par_iter()
		.filter(|candidate| {
			candidate.path != target_path
				&& !linking.contains(candidate.path)
				&& pattern.is_mentioned_in(candidate.body)
		})
		.map(|candidate| candidate.path)
		.collect()
}
