use super::constants::PATH_SEPARATOR;
use super::constants::{
	DEFAULT_DATE_FORMAT, MAX_DAY, MAX_MONTH, MONTH_KEY_FACTOR, SHORT_YEAR_BASE, YEAR_KEY_FACTOR,
};
use super::tokens::{Field, spec_of};
use super::{Segment, check_title_format, segments};

fn take_digits(text: &str, min: usize, max: usize) -> Option<(i32, &str)> {
	let count = text
		.bytes()
		.take(max)
		.take_while(u8::is_ascii_digit)
		.count();

	if count < min {
		return None;
	}

	let (digits, rest) = text.split_at(count);

	Some((digits.parse().ok()?, rest))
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
	let (mut year, mut month, mut day) = (0, 1, 1);
	let mut rest = text;

	for segment in name_segments(segments(effective_pattern(pattern))) {
		match segment {
			Segment::Literal(literal) => rest = rest.strip_prefix(literal)?,
			Segment::Token(token) => {
				let read = spec_of(token).read?;
				let (value, next) = take_digits(rest, read.min, read.max)?;
				rest = next;

				match read.field {
					Field::Year => year = value,
					Field::YearShort => year = SHORT_YEAR_BASE + value,
					Field::Month => month = value,
					Field::Day => day = value,
				}
			}
		}
	}

	let valid = rest.is_empty()
		&& (1..=MAX_MONTH as i32).contains(&month)
		&& (1..=MAX_DAY as i32).contains(&day);

	valid.then_some(year * YEAR_KEY_FACTOR + month * MONTH_KEY_FACTOR + day)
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
