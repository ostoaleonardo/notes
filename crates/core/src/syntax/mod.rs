mod block_columns;
mod blocks;
mod code;
mod compose;
pub(crate) mod constants;
pub(crate) mod file_refs;
pub(crate) use file_refs::{replace_spans, table_ranges};
mod footnotes;
mod frontmatter;
mod lines;
mod link_name;
mod links;
pub(crate) mod patterns;
mod read_document;
mod read_headings;
pub(crate) mod regions;
mod tags;
mod yaml_emit;

pub use block_columns::{BlockColumn, BlockColumns, SpanColumns};
pub use blocks::{
	Block, BlockIndex, BlockOptions, Definition, DefinitionKind, scan_blocks, scan_blocks_utf16,
};
pub(crate) use code::{code_segments, map_outside_code};
pub use compose::{Decomposed, NoteFields, compose, decompose};
pub(crate) use lines::{Line, split_lines};
pub use link_name::normalize;
pub use read_document::{ReadDocument, ReadWindow, WindowFootnote};
pub use read_headings::HeadingLocation;
pub(crate) use regions::open_lines;

use crate::model::{ParsedNote, Tag};

pub fn parse_note(text: &str) -> ParsedNote {
	let split = frontmatter::split(text);
	let metadata = frontmatter::read_metadata(split.raw);

	let note_tags = tags::frontmatter_tags(&metadata.mapping)
		.into_iter()
		.map(|name| Tag {
			name,
			inline: false,
		})
		.chain(
			tags::inline_tags(split.body)
				.into_iter()
				.map(|name| Tag { name, inline: true }),
		)
		.collect();

	let content = match split.raw {
		Some(raw) if !raw.is_empty() => {
			[raw, constants::FRONTMATTER_PROPERTY_SEPARATOR, split.body].concat()
		}
		_ => split.body.to_string(),
	};

	let links = links::extract(split.body);

	ParsedNote {
		tags: note_tags,
		links: links.wiki,
		markdown_links: links.markdown,
		file_refs: file_refs::extract(split.body),
		properties: frontmatter::properties(&metadata.mapping),
		frontmatter: split.raw.map(str::to_string),
		invalid_frontmatter: metadata.invalid,
		content,
	}
}

pub fn search_text(text: &str) -> String {
	let split = frontmatter::split(text);

	match split.raw {
		Some(raw) if !raw.is_empty() => {
			[raw, constants::FRONTMATTER_PROPERTY_SEPARATOR, split.body].concat()
		}
		_ => split.body.to_string(),
	}
}

pub fn body_of(text: &str) -> &str {
	frontmatter::split(text).body
}

pub fn inline_tags(text: &str) -> Vec<String> {
	tags::inline_tags(frontmatter::split(text).body)
}

pub fn wiki_links(text: &str) -> Vec<String> {
	links::extract(frontmatter::split(text).body)
		.wiki
		.into_iter()
		.map(|link| link.text)
		.collect()
}

pub use footnotes::{Footnote, FootnoteUse};
