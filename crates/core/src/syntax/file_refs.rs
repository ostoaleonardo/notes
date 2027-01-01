use super::code::code_segments;
use super::constants::{ANCHOR_SEPARATOR, PATH_SEPARATOR, REFERENCE_HINTS};
use super::link_name::normalize;
use super::patterns::{HTML_SOURCE, URL_SCHEME, WIKI_LINK, WIKI_LINK_TARGET_GROUP};
use crate::attachments::file_kind;
use crate::model::{FileRef, FileRefSyntax};
use crate::source::percent;
use pulldown_cmark::{Event, Options, Parser, Tag};

pub fn extract(body: &str) -> Vec<FileRef> {
	let mut references = markdown_references(body);
	let mut cursor = 0;

	for code in code_segments(body) {
		scan_segment(&body[cursor..code.start], &mut references);
		cursor = code.end;
	}

	scan_segment(&body[cursor..], &mut references);
	references
}

fn markdown_references(body: &str) -> Vec<FileRef> {
	if !REFERENCE_HINTS.iter().any(|hint| body.contains(hint)) {
		return Vec::new();
	}

	Parser::new_ext(body, Options::ENABLE_TABLES | Options::ENABLE_FOOTNOTES)
		.filter_map(|event| match event {
			Event::Start(Tag::Image { dest_url, .. } | Tag::Link { dest_url, .. }) => {
				url_reference(FileRefSyntax::Markdown, &dest_url)
			}
			_ => None,
		})
		.collect()
}

fn scan_segment(segment: &str, references: &mut Vec<FileRef>) {
	references.extend(WIKI_LINK.captures_iter(segment).filter_map(|captures| {
		let target = &captures[WIKI_LINK_TARGET_GROUP];

		reference(FileRefSyntax::Wiki, target, without_anchor(target))
	}));
	references.extend(HTML_SOURCE.captures_iter(segment).filter_map(|captures| {
		let source = captures.iter().skip(1).flatten().next()?;

		url_reference(FileRefSyntax::Html, source.as_str())
	}));
}

fn url_reference(syntax: FileRefSyntax, url: &str) -> Option<FileRef> {
	if URL_SCHEME.is_match(url) {
		return None;
	}

	reference(syntax, url, &percent::decode(without_anchor(url)))
}

fn reference(syntax: FileRefSyntax, target: &str, path: &str) -> Option<FileRef> {
	let filename = path.trim().rsplit(PATH_SEPARATOR).next()?;

	file_kind(filename)?;

	Some(FileRef {
		syntax,
		target: target.to_string(),
		name: normalize(filename),
	})
}

fn without_anchor(target: &str) -> &str {
	target
		.split_once(ANCHOR_SEPARATOR)
		.map_or(target, |(path, _)| path)
}
