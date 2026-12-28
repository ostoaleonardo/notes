use super::block_columns::BlockColumns;
use super::blocks::{BlockIndex, BlockOptions, scan_blocks, to_utf16};
use super::constants::{FOOTNOTE_LABEL_PREFIX, HOISTED_SEPARATOR, REFERENCE_SEPARATOR};
use super::patterns::{BRACKET_LABEL, DEFINITION_LABEL};
use super::read_headings::{HeadingLocation, locate_heading};
use regex::Captures;
use std::collections::{HashMap, HashSet};
use std::ops::Range;

pub struct ReadDocument {
	text: String,
	index: BlockIndex,
	definitions: HashMap<String, Range<usize>>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WindowFootnote {
	pub index: usize,
	pub label: String,
	pub before: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReadWindow {
	pub text: String,
	pub footnotes: Vec<WindowFootnote>,
}

fn label_key(captures: &Captures) -> String {
	let label = &captures[2];

	if captures[1].is_empty() {
		label
			.split_whitespace()
			.collect::<Vec<_>>()
			.join(" ")
			.to_lowercase()
	} else {
		format!("{FOOTNOTE_LABEL_PREFIX}{}", label.trim())
	}
}

impl ReadDocument {
	pub fn open(text: String, options: BlockOptions) -> Self {
		let index = scan_blocks(&text, options);
		let mut definitions = HashMap::new();

		for definition in &index.definitions {
			let range = definition.start..definition.end;

			if let Some(captures) = DEFINITION_LABEL.captures(&text[range.clone()]) {
				definitions.entry(label_key(&captures)).or_insert(range);
			}
		}

		Self {
			text,
			index,
			definitions,
		}
	}

	pub fn columns(&self) -> BlockColumns {
		let mut index = self.index.clone();
		to_utf16(&self.text, &mut index);

		index.columns()
	}

	pub fn window(&self, position: usize) -> Option<ReadWindow> {
		if position == self.index.blocks.len() {
			return Some(ReadWindow {
				text: self.with_definitions(&self.footer_references()),
				footnotes: Vec::new(),
			});
		}

		let block = self.index.blocks.get(position)?;
		let footnotes = block
			.footnotes
			.iter()
			.map(|used| WindowFootnote {
				index: used.footnote,
				label: self.index.footnotes[used.footnote].label.clone(),
				before: used.before,
			})
			.collect();

		Some(ReadWindow {
			text: self.with_definitions(&self.text[block.start..block.end]),
			footnotes,
		})
	}

	pub fn footnote_block(&self, number: usize) -> Option<usize> {
		let footnote = self.index.footnotes.get(number.checked_sub(1)?)?;

		Some(footnote.first_block)
	}

	pub fn heading(
		&self,
		anchor: Option<&str>,
		position: Option<usize>,
	) -> Option<HeadingLocation> {
		locate_heading(&self.index.headings, anchor, position)
	}

	fn footer_references(&self) -> String {
		self.index
			.footnotes
			.iter()
			.flat_map(|footnote| {
				let reference = format!("[{FOOTNOTE_LABEL_PREFIX}{}]", footnote.label);

				std::iter::repeat_n(reference, footnote.references)
			})
			.collect::<Vec<_>>()
			.join(REFERENCE_SEPARATOR)
	}

	fn with_definitions(&self, block: &str) -> String {
		let mut seen = HashSet::new();
		let hoisted: Vec<&str> = BRACKET_LABEL
			.captures_iter(block)
			.map(|captures| label_key(&captures))
			.filter_map(|key| {
				let range = self.definitions.get(&key)?.clone();

				seen.insert(key).then(|| self.text[range].trim_end())
			})
			.collect();

		if hoisted.is_empty() {
			return block.to_string();
		}

		std::iter::once(block.trim_end())
			.chain(hoisted)
			.collect::<Vec<_>>()
			.join(HOISTED_SEPARATOR)
	}
}
