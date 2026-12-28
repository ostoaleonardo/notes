use super::constants::{
	BRACKET_OPEN, CARRIAGE_RETURN, DEFAULT_BLOCK_MAX_BYTES, DEFAULT_BLOCK_TARGET_BYTES,
	MIN_BLOCK_LINES, NEWLINE, SPACE, TAB, TABLE_CELL_SEPARATOR,
};
use super::footnotes::{self, Candidate, Footnote, FootnoteUse};
use super::frontmatter;
use super::patterns::{
	FOOTNOTE_DEFINITION, REFERENCE_DEFINITION, ROOT_LIST_MARKER, TABLE_DELIMITER,
};
use super::regions::{Region, advance};
use crate::headings::{LocatedHeading, parse_heading};
use std::collections::HashSet;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Block {
	pub start: usize,
	pub end: usize,
	pub first_line: usize,
	pub line_count: usize,
	pub forced: bool,
	pub footnotes: Vec<FootnoteUse>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DefinitionKind {
	Reference,
	Footnote,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Definition {
	pub kind: DefinitionKind,
	pub start: usize,
	pub end: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct BlockIndex {
	pub body_start: usize,
	pub blocks: Vec<Block>,
	pub definitions: Vec<Definition>,
	pub footnotes: Vec<Footnote>,
	pub headings: Vec<LocatedHeading>,
}

#[derive(Debug, Clone, Copy)]
pub struct BlockOptions {
	pub target_bytes: usize,
	pub max_bytes: usize,
}

impl Default for BlockOptions {
	fn default() -> Self {
		Self {
			target_bytes: DEFAULT_BLOCK_TARGET_BYTES,
			max_bytes: DEFAULT_BLOCK_MAX_BYTES,
		}
	}
}

struct Line<'a> {
	text: &'a str,
	start: usize,
	number: usize,
}

fn lines_of(text: &str, offset: usize, first_number: usize) -> impl Iterator<Item = Line<'_>> {
	let mut start = 0;
	let mut number = first_number;

	std::iter::from_fn(move || {
		if start > text.len() || (start == text.len() && start > 0) {
			return None;
		}

		let end = text[start..]
			.find(NEWLINE)
			.map_or(text.len(), |found| start + found);
		let line = Line {
			text: text[start..end].trim_end_matches(CARRIAGE_RETURN),
			start: offset + start,
			number,
		};

		start = end + NEWLINE.len_utf8();
		number += 1;

		Some(line)
	})
}

fn is_blank(line: &str) -> bool {
	line.trim().is_empty()
}

fn starts_at_root(line: &str) -> bool {
	!line.starts_with([char::from(SPACE), char::from(TAB)])
}

fn is_safe_start(line: &str, previous_blank: bool) -> bool {
	previous_blank && !is_blank(line) && starts_at_root(line) && !ROOT_LIST_MARKER.is_match(line)
}

fn starts_table(line: &str, previous_has_cells: bool) -> bool {
	previous_has_cells && line.contains(TABLE_CELL_SEPARATOR) && TABLE_DELIMITER.is_match(line)
}

fn definition_kind(line: &str) -> Option<DefinitionKind> {
	if !line.contains(BRACKET_OPEN) {
		return None;
	}

	if FOOTNOTE_DEFINITION.is_match(line) {
		Some(DefinitionKind::Footnote)
	} else if REFERENCE_DEFINITION.is_match(line) {
		Some(DefinitionKind::Reference)
	} else {
		None
	}
}

struct Scan {
	blocks: Vec<Block>,
	definitions: Vec<Definition>,
	candidates: Vec<Candidate>,
	defined: HashSet<String>,
	headings: Vec<LocatedHeading>,
	block_start: usize,
	block_first_line: usize,
	open_definition: Option<(DefinitionKind, usize)>,
}

impl Scan {
	fn close_block(&mut self, end: usize, next_line: usize, forced: bool) {
		self.blocks.push(Block {
			start: self.block_start,
			end,
			first_line: self.block_first_line,
			line_count: (next_line - self.block_first_line).max(MIN_BLOCK_LINES),
			forced,
			footnotes: Vec::new(),
		});
		self.block_start = end;
		self.block_first_line = next_line;
	}

	fn close_definition(&mut self, end: usize) {
		if let Some((kind, start)) = self.open_definition.take() {
			self.definitions.push(Definition { kind, start, end });
		}
	}
}

pub fn scan_blocks(text: &str, options: BlockOptions) -> BlockIndex {
	let body_start = text.len() - frontmatter::split(text).body.len();
	let first_number = text[..body_start].matches(NEWLINE).count();
	let mut scan = Scan {
		blocks: Vec::new(),
		definitions: Vec::new(),
		candidates: Vec::new(),
		defined: HashSet::new(),
		headings: Vec::new(),
		block_start: body_start,
		block_first_line: first_number,
		open_definition: None,
	};
	let mut region = Region::Open;
	let mut previous_blank = true;
	let mut previous_has_cells = false;
	let mut in_table = false;

	for line in lines_of(&text[body_start..], body_start, first_number) {
		let size = line.start - scan.block_start;
		let in_open = region.is_open();

		in_table = in_open
			&& !is_blank(line.text)
			&& (in_table || starts_table(line.text, previous_has_cells));

		if in_open {
			if is_safe_start(line.text, previous_blank) && size >= options.target_bytes {
				scan.close_block(line.start, line.number, false);
			} else if size >= options.max_bytes && !in_table {
				scan.close_block(line.start, line.number, true);
			}

			track_definition(&mut scan, &line);
			track_references(&mut scan, &line);
			track_heading(&mut scan, &line);
		} else if size >= options.max_bytes {
			scan.close_block(line.start, line.number, true);
		}

		region = advance(region, line.text);
		previous_blank = is_blank(line.text);
		previous_has_cells = line.text.contains(TABLE_CELL_SEPARATOR);
	}

	scan.close_definition(text.len());

	if scan.block_start < text.len() || scan.blocks.is_empty() {
		let total_lines = text.matches(NEWLINE).count() + 1;
		scan.close_block(text.len(), total_lines, false);
	}

	let (footnotes, uses) = footnotes::number(scan.candidates, &scan.defined, scan.blocks.len());

	for (block, block_uses) in scan.blocks.iter_mut().zip(uses) {
		block.footnotes = block_uses;
	}

	BlockIndex {
		body_start,
		blocks: scan.blocks,
		definitions: scan.definitions,
		footnotes,
		headings: scan.headings,
	}
}

fn track_heading(scan: &mut Scan, line: &Line) {
	if let Some((level, text)) = parse_heading(line.text) {
		scan.headings.push(LocatedHeading {
			level,
			text,
			block: scan.blocks.len(),
		});
	}
}

fn track_references(scan: &mut Scan, line: &Line) {
	if let Some(label) = footnotes::definition_label(line.text) {
		scan.defined.insert(label.to_string());
	}

	for label in footnotes::references_in(line.text) {
		scan.candidates.push(Candidate {
			block: scan.blocks.len(),
			label: label.to_string(),
		});
	}
}

fn track_definition(scan: &mut Scan, line: &Line) {
	let continues =
		scan.open_definition.is_some() && !starts_at_root(line.text) && !is_blank(line.text);

	if continues {
		return;
	}

	scan.close_definition(line.start);

	if let Some(kind) = definition_kind(line.text) {
		scan.open_definition = Some((kind, line.start));
	}
}

pub fn scan_blocks_utf16(text: &str, options: BlockOptions) -> BlockIndex {
	let mut index = scan_blocks(text, options);
	to_utf16(text, &mut index);

	index
}

pub(super) fn to_utf16(text: &str, index: &mut BlockIndex) {
	let mut offsets: Vec<usize> = std::iter::once(index.body_start)
		.chain(
			index
				.blocks
				.iter()
				.flat_map(|block| [block.start, block.end]),
		)
		.chain(
			index
				.definitions
				.iter()
				.flat_map(|definition| [definition.start, definition.end]),
		)
		.collect();

	offsets.sort_unstable();
	offsets.dedup();

	let units = utf16_units(text, &offsets);
	let convert = |offset: usize| units[offsets.binary_search(&offset).expect("known offset")];

	index.body_start = convert(index.body_start);

	for block in &mut index.blocks {
		block.start = convert(block.start);
		block.end = convert(block.end);
	}

	for definition in &mut index.definitions {
		definition.start = convert(definition.start);
		definition.end = convert(definition.end);
	}
}

fn utf16_units(text: &str, sorted_offsets: &[usize]) -> Vec<usize> {
	let mut units = Vec::with_capacity(sorted_offsets.len());
	let mut targets = sorted_offsets.iter().peekable();
	let mut count = 0;

	for (byte, character) in text.char_indices() {
		while targets.next_if(|offset| **offset == byte).is_some() {
			units.push(count);
		}

		count += character.len_utf16();
	}

	while targets.next().is_some() {
		units.push(count);
	}

	units
}
