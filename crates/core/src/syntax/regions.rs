use super::code::{Fence, closes_fence, opening_fence};
use super::constants::{COMMENT_CLOSE, COMMENT_OPEN, MATH_FENCE, TAG_OPEN};
use super::frontmatter;
use super::lines::{Line, split_lines};
use super::patterns::{RAW_HTML_CLOSE, RAW_HTML_OPEN};

#[derive(Clone, Copy)]
pub(crate) enum Region {
	Open,
	Fence(Fence),
	Comment,
	RawHtml,
	Math,
}

impl Region {
	pub(crate) fn is_open(&self) -> bool {
		matches!(self, Region::Open)
	}
}

pub(crate) fn advance(region: Region, line: &str) -> Region {
	match region {
		Region::Fence(fence) => {
			if closes_fence(line, fence) {
				Region::Open
			} else {
				region
			}
		}
		Region::Comment => {
			if line.contains(COMMENT_CLOSE) {
				Region::Open
			} else {
				region
			}
		}
		Region::RawHtml => {
			if RAW_HTML_CLOSE.is_match(line) {
				Region::Open
			} else {
				region
			}
		}
		Region::Math => {
			if line.matches(MATH_FENCE).count() % 2 == 1 {
				Region::Open
			} else {
				region
			}
		}
		Region::Open => open_region(line),
	}
}

fn open_region(line: &str) -> Region {
	if let Some(fence) = opening_fence(line) {
		return Region::Fence(fence);
	}

	if let Some(opened) = line.find(COMMENT_OPEN)
		&& !line[opened..].contains(COMMENT_CLOSE)
	{
		return Region::Comment;
	}

	if line.contains(TAG_OPEN) && RAW_HTML_OPEN.is_match(line) && !RAW_HTML_CLOSE.is_match(line) {
		return Region::RawHtml;
	}

	if line.matches(MATH_FENCE).count() % 2 == 1 {
		return Region::Math;
	}

	Region::Open
}

pub(crate) fn open_lines(text: &str) -> Vec<Line<'_>> {
	let body_start = text.len() - frontmatter::split(text).body.len();
	let mut region = Region::Open;
	let mut lines = Vec::new();

	for line in split_lines(&text[body_start..]) {
		let line = Line {
			text: line.text,
			start: line.start + body_start,
		};
		let was_open = region.is_open();

		region = advance(region, line.text);

		if was_open {
			lines.push(line);
		}
	}

	lines
}
