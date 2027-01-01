use super::code::code_segments;
use super::constants::{
	ANCHOR_SEPARATOR, DEFINITION_OPEN, INLINE_TARGET_OPEN, PATH_SEPARATOR, REFERENCE_HINTS,
};
use super::link_name::normalize;
use super::patterns::{HTML_SOURCE, URL_SCHEME, WIKI_LINK, WIKI_LINK_TARGET_GROUP};
use crate::attachments::file_kind;
use crate::model::{FileRef, FileRefSyntax};
use crate::source::percent;
use pulldown_cmark::{Event, LinkType, Options, Parser, Tag};
use std::ops::Range;

pub struct LocatedFileRef {
	pub reference: FileRef,
	pub path: String,
	pub span: Option<Range<usize>>,
	pub embedded: bool,
}

pub fn extract(body: &str) -> Vec<FileRef> {
	locate(body)
		.into_iter()
		.map(|found| found.reference)
		.collect()
}

pub fn locate(body: &str) -> Vec<LocatedFileRef> {
	let mut references = markdown_references(body);
	let mut cursor = 0;

	for code in code_segments(body) {
		scan_segment(&body[cursor..code.start], cursor, &mut references);
		cursor = code.end;
	}

	scan_segment(&body[cursor..], cursor, &mut references);
	references
}

pub fn replace_spans(body: &str, mut edits: Vec<(Range<usize>, String)>) -> Option<String> {
	if edits.is_empty() {
		return None;
	}

	edits.sort_by_key(|(span, _)| span.start);
	edits.dedup_by_key(|(span, _)| span.start);

	let mut result = body.to_string();

	for (span, text) in edits.into_iter().rev() {
		result.replace_range(span, &text);
	}

	Some(result)
}

pub fn table_ranges(body: &str) -> Vec<Range<usize>> {
	Parser::new_ext(body, Options::ENABLE_TABLES)
		.into_offset_iter()
		.filter_map(|(event, range)| matches!(event, Event::Start(Tag::Table(_))).then_some(range))
		.collect()
}

fn markdown_references(body: &str) -> Vec<LocatedFileRef> {
	if !REFERENCE_HINTS.iter().any(|hint| body.contains(hint)) {
		return Vec::new();
	}

	let options = Options::ENABLE_TABLES | Options::ENABLE_FOOTNOTES;
	let mut events = Parser::new_ext(body, options).into_offset_iter();
	let mut references = Vec::new();

	while let Some((event, range)) = events.next() {
		let embedded = matches!(event, Event::Start(Tag::Image { .. }));
		let Event::Start(
			Tag::Image {
				link_type,
				dest_url,
				id,
				..
			}
			| Tag::Link {
				link_type,
				dest_url,
				id,
				..
			},
		) = event
		else {
			continue;
		};
		let (scope, opening) = match link_type {
			LinkType::Inline => (Some(range), INLINE_TARGET_OPEN),
			_ => (
				events
					.reference_definitions()
					.get(&id)
					.map(|definition| definition.span.clone()),
				DEFINITION_OPEN,
			),
		};
		let span = scope.and_then(|scope| written_span(body, scope, opening, &dest_url));

		references.extend(url_reference(
			FileRefSyntax::Markdown,
			&dest_url,
			span,
			embedded,
		));
	}

	references
}

fn written_span(body: &str, scope: Range<usize>, opening: &str, url: &str) -> Option<Range<usize>> {
	let text = &body[scope.clone()];
	let from = text.rfind(opening)? + opening.len();
	let start = scope.start + from + text[from..].find(url)?;

	Some(start..start + url.len())
}

fn scan_segment(segment: &str, offset: usize, references: &mut Vec<LocatedFileRef>) {
	references.extend(WIKI_LINK.captures_iter(segment).filter_map(|captures| {
		let found = captures.get(WIKI_LINK_TARGET_GROUP)?;
		let path = without_anchor(found.as_str()).trim();
		let start = offset + found.start() + found.as_str().find(path)?;

		located(
			FileRefSyntax::Wiki,
			found.as_str(),
			path.to_string(),
			Some(start..start + path.len()),
			true,
		)
	}));
	references.extend(HTML_SOURCE.captures_iter(segment).filter_map(|captures| {
		let source = captures.iter().skip(1).flatten().next()?;
		let span = offset + source.start()..offset + source.end();

		url_reference(FileRefSyntax::Html, source.as_str(), Some(span), true)
	}));
}

fn url_reference(
	syntax: FileRefSyntax,
	url: &str,
	span: Option<Range<usize>>,
	embedded: bool,
) -> Option<LocatedFileRef> {
	if URL_SCHEME.is_match(url) {
		return None;
	}

	let written = without_anchor(url);
	let span = span.map(|span| span.start..span.start + written.len());

	located(syntax, url, percent::decode(written), span, embedded)
}

fn located(
	syntax: FileRefSyntax,
	target: &str,
	path: String,
	span: Option<Range<usize>>,
	embedded: bool,
) -> Option<LocatedFileRef> {
	let filename = path.trim().rsplit(PATH_SEPARATOR).next()?;

	file_kind(filename)?;

	let reference = FileRef {
		syntax,
		target: target.to_string(),
		name: normalize(filename),
	};

	Some(LocatedFileRef {
		reference,
		path,
		span,
		embedded,
	})
}

fn without_anchor(target: &str) -> &str {
	target
		.split_once(ANCHOR_SEPARATOR)
		.map_or(target, |(path, _)| path)
}
