use super::constants::PATH_SEPARATOR;
use super::constants::{
	ASCII_COMMA, DECIMAL_RADIX, MAX_FLEXIBLE_DIGITS, MAX_ORDINAL_SUFFIX_CHARS, MONTH_COUNT,
	ORDINAL_SUFFIX_MARKS,
};
use super::constants::{
	DEFAULT_DATE_FORMAT, MAX_DAY, MAX_MONTH, MONTH_KEY_FACTOR, SHORT_YEAR_BASE, YEAR_KEY_FACTOR,
};
use super::tokens::{Field, NameList, Read, spec_of};
use super::{Locale, Segment, check_title_format, expand_format, segments};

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

fn name_lists(locale: &Locale, list: NameList) -> Vec<&'static str> {
	match list {
		NameList::MonthLong => [locale.months_long, locale.months_long_format].concat(),
		NameList::MonthShort => [locale.months_short, locale.months_short_format].concat(),
		NameList::WeekdayLong => locale.weekdays_long.to_vec(),
		NameList::WeekdayShort => locale.weekdays_short.to_vec(),
	}
}

fn apply(fields: Fields, field: Field, value: i32) -> Fields {
	match field {
		Field::Year => Fields {
			year: value,
			..fields
		},
		Field::YearShort => Fields {
			year: SHORT_YEAR_BASE + value,
			..fields
		},
		Field::Month => Fields {
			month: value,
			..fields
		},
		Field::Day => Fields {
			day: value,
			..fields
		},
	}
}

fn is_suffix_char(character: char) -> bool {
	character.is_alphabetic() || ORDINAL_SUFFIX_MARKS.contains(&character)
}

fn ordinal_suffix_ends(text: &str) -> Vec<usize> {
	let mut ends = vec![0];

	for (position, character) in text.char_indices().take(MAX_ORDINAL_SUFFIX_CHARS) {
		if !is_suffix_char(character) {
			break;
		}

		ends.push(position + character.len_utf8());
	}

	ends.reverse();

	ends
}

fn read_names<'t>(list: NameList, locale: &Locale, text: &'t str) -> Vec<(Option<i32>, &'t str)> {
	let is_month = matches!(list, NameList::MonthLong | NameList::MonthShort);

	let mut found: Vec<(Option<i32>, &str)> = name_lists(locale, list)
		.into_iter()
		.enumerate()
		.filter(|(_, name)| !name.is_empty())
		.filter_map(|(index, name)| {
			let rest = text.strip_prefix(name)?;
			let month = is_month.then_some((index % MONTH_COUNT) as i32 + 1);

			Some((month, rest))
		})
		.collect();

	found.sort_by_key(|(_, rest)| rest.len());

	found
}

fn read_segments(
	parts: &[Segment<'_>],
	text: &str,
	fields: Fields,
	locale: &Locale,
) -> Option<Fields> {
	let Some((segment, tail)) = parts.split_first() else {
		return (text.is_empty() && is_valid(fields)).then_some(fields);
	};

	match segment {
		Segment::Literal(literal) | Segment::Escaped(literal) => {
			read_segments(tail, text.strip_prefix(literal)?, fields, locale)
		}
		Segment::Token(token) => match spec_of(*token).read? {
			Read::Digits(read) => (read.min..=read.max).rev().find_map(|width| {
				let (value, rest) = digit_run(text, width)?;

				read_segments(tail, rest, apply(fields, read.field, value), locale)
			}),
			Read::Ordinal => (1..=MAX_FLEXIBLE_DIGITS).rev().find_map(|width| {
				let (value, after) = digit_run(text, width)?;

				ordinal_suffix_ends(after).into_iter().find_map(|end| {
					read_segments(
						tail,
						&after[end..],
						apply(fields, Field::Day, value),
						locale,
					)
				})
			}),
			Read::Name(list) => {
				read_names(list, locale, text)
					.into_iter()
					.find_map(|(month, rest)| {
						let next = Fields {
							month: month.unwrap_or(fields.month),
							..fields
						};

						read_segments(tail, rest, next, locale)
					})
			}
		},
	}
}

fn effective_pattern<'a>(pattern: &'a str, locale: &Locale) -> &'a str {
	if pattern.trim().is_empty() || check_title_format(pattern, locale).is_some() {
		DEFAULT_DATE_FORMAT
	} else {
		pattern
	}
}

fn name_segments(parts: Vec<Segment<'_>>) -> Vec<Segment<'_>> {
	let last_folder = parts.iter().rposition(|segment| {
		segment
			.text()
			.is_some_and(|text| text.contains(PATH_SEPARATOR))
	});

	let Some(index) = last_folder else {
		return parts;
	};

	let mut name = Vec::new();

	for (position, segment) in parts.into_iter().enumerate() {
		match segment {
			Segment::Literal(text) | Segment::Escaped(text) if position == index => {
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

fn latin_symbols(text: &str, locale: &Locale) -> String {
	text.chars()
		.map(|character| {
			if locale
				.comma
				.is_some_and(|comma| comma.starts_with(character))
			{
				return ASCII_COMMA;
			}

			let position = locale
				.digits
				.and_then(|digits| digits.chars().position(|local| local == character));

			match position {
				Some(value) => char::from_digit(value as u32, DECIMAL_RADIX).unwrap_or(character),
				None => character,
			}
		})
		.collect()
}

pub fn parse_date(text: &str, pattern: &str, locale: &Locale) -> Option<i32> {
	let expanded = expand_format(effective_pattern(pattern, locale), locale);
	let parts = name_segments(segments(&expanded));
	let start = Fields {
		year: 0,
		month: 1,
		day: 1,
	};
	let read = read_segments(&parts, &latin_symbols(text, locale), start, locale)?;

	Some(read.year * YEAR_KEY_FACTOR + read.month * MONTH_KEY_FACTOR + read.day)
}

pub fn adjacent_title(
	titles: &[String],
	current: &str,
	pattern: &str,
	previous: bool,
	locale: &Locale,
) -> Option<String> {
	let current_key = parse_date(current, pattern, locale)?;

	let candidates = titles.iter().filter_map(|title| {
		let key = parse_date(title, pattern, locale)?;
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
