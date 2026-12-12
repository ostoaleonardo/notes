use super::constants::PATH_SEPARATOR;
use super::constants::{
	DEFAULT_DATE_FORMAT, MAX_DAY, MAX_MONTH, MONTH_KEY_FACTOR, SHORT_YEAR_BASE, YEAR_KEY_FACTOR,
};
use super::tokens::{Field, spec_of};
use super::{Segment, check_title_format, segments};

#[derive(Clone, Copy)]
struct Fields {
	year: i32,
	month: i32,
	day: i32,
}

fn digit_run(text: &str, width: usize) -> Option<(i32, &str)> {
	if text.len() < width || !text.as_bytes()[..width].iter().all(u8::is_ascii_digit) {
		return None;
	}

	let (digits, rest) = text.split_at(width);

	Some((digits.parse().ok()?, rest))
}

fn is_valid(fields: Fields) -> bool {
	(1..=MAX_MONTH as i32).contains(&fields.month) && (1..=MAX_DAY as i32).contains(&fields.day)
}

fn read_segments(parts: &[Segment<'_>], text: &str, fields: Fields) -> Option<Fields> {
	let Some((segment, tail)) = parts.split_first() else {
		return (text.is_empty() && is_valid(fields)).then_some(fields);
	};

	match segment {
		Segment::Literal(literal) => read_segments(tail, text.strip_prefix(literal)?, fields),
		Segment::Token(token) => {
			let read = spec_of(*token).read?;

			(read.min..=read.max).rev().find_map(|width| {
				let (value, rest) = digit_run(text, width)?;
				let mut next = fields;

				match read.field {
					Field::Year => next.year = value,
					Field::YearShort => next.year = SHORT_YEAR_BASE + value,
					Field::Month => next.month = value,
					Field::Day => next.day = value,
				}

				read_segments(tail, rest, next)
			})
		}
	}
}

fn effective_pattern(pattern: &str) -> &str {
	if pattern.trim().is_empty() || check_title_format(pattern).is_some() {
		DEFAULT_DATE_FORMAT
	} else {
		pattern
	}
}

fn name_segments(parts: Vec<Segment<'_>>) -> Vec<Segment<'_>> {
	let last_folder = parts.iter().rposition(
		|segment| matches!(segment, Segment::Literal(text) if text.contains(PATH_SEPARATOR)),
	);

	let Some(index) = last_folder else {
		return parts;
	};

	let mut name = Vec::new();

	for (position, segment) in parts.into_iter().enumerate() {
		match segment {
			Segment::Literal(text) if position == index => {
				let tail = text.rsplit(PATH_SEPARATOR).next().unwrap_or_default();

				if !tail.is_empty() {
					name.push(Segment::Literal(tail));
				}
			}
			other if position > index => name.push(other),
			_ => {}
		}
	}

	name
}

pub fn parse_date(text: &str, pattern: &str) -> Option<i32> {
	let parts = name_segments(segments(effective_pattern(pattern)));
	let start = Fields {
		year: 0,
		month: 1,
		day: 1,
	};
	let read = read_segments(&parts, text, start)?;

	Some(read.year * YEAR_KEY_FACTOR + read.month * MONTH_KEY_FACTOR + read.day)
}

pub fn adjacent_title(
	titles: &[String],
	current: &str,
	pattern: &str,
	previous: bool,
) -> Option<String> {
	let current_key = parse_date(current, pattern)?;

	let candidates = titles.iter().filter_map(|title| {
		let key = parse_date(title, pattern)?;
		let beyond = if previous {
			key < current_key
		} else {
			key > current_key
		};

		beyond.then_some((key, title))
	});

	let best = if previous {
		candidates.max_by_key(|(key, _)| *key)
	} else {
		candidates.min_by_key(|(key, _)| *key)
	};

	best.map(|(_, title)| title.clone())
}
