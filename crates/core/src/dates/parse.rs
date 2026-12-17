use super::constants::{
	ASCII_COMMA, DECIMAL_RADIX, DEFAULT_DATE_FORMAT, MAX_ORDINAL_SUFFIX_CHARS, MONTH_COUNT,
	ORDINAL_SUFFIX_MARKS, PATH_SEPARATOR,
};
use super::resolve::{Fields, resolve};
use super::tokens::{Digits, NameList, Read, spec_of};
use super::{Era, Locale, Segment, check_title_format, expand_format, segments};

const OFFSET_SIGNS: [char; 2] = ['+', '-'];
const OFFSET_PART_WIDTH: usize = 2;

#[derive(Clone, Copy)]
enum NameValue {
	Month(i32),
	Weekday(i32),
	Meridiem(&'static str),
	Era(&'static Era),
}

fn digit_run(text: &str, width: usize) -> Option<(i64, &str)> {
	if text.len() < width || !text.as_bytes()[..width].iter().all(u8::is_ascii_digit) {
		return None;
	}

	let (digits, rest) = text.split_at(width);

	Some((digits.parse().ok()?, rest))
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

fn indexed(
	names: &[&'static str],
	value: fn(usize) -> NameValue,
) -> Vec<(&'static str, NameValue)> {
	names
		.iter()
		.enumerate()
		.map(|(index, name)| (*name, value(index)))
		.collect()
}

fn meridiem_labels(locale: &Locale) -> Vec<(&'static str, NameValue)> {
	let mut labels: Vec<&'static str> = Vec::new();

	for label in locale.meridiem_lower.iter().chain(&locale.meridiem_upper) {
		if !labels.contains(label) {
			labels.push(label);
		}
	}

	labels
		.into_iter()
		.map(|label| (label, NameValue::Meridiem(label)))
		.collect()
}

fn era_names(
	locale: &Locale,
	pick: fn(&'static Era) -> &'static str,
) -> Vec<(&'static str, NameValue)> {
	locale
		.eras
		.iter()
		.map(|era| (pick(era), NameValue::Era(era)))
		.collect()
}

fn name_entries(locale: &Locale, list: NameList) -> Vec<(&'static str, NameValue)> {
	let month = |index: usize| NameValue::Month((index % MONTH_COUNT) as i32 + 1);
	let weekday = |index: usize| NameValue::Weekday(index as i32);

	match list {
		NameList::MonthLong => indexed(
			&[locale.months_long, locale.months_long_format].concat(),
			month,
		),
		NameList::MonthShort => indexed(
			&[locale.months_short, locale.months_short_format].concat(),
			month,
		),
		NameList::WeekdayLong => indexed(&locale.weekdays_long, weekday),
		NameList::WeekdayShort => indexed(&locale.weekdays_short, weekday),
		NameList::WeekdayMin => indexed(&locale.weekdays_min, weekday),
		NameList::Meridiem => meridiem_labels(locale),
		NameList::EraAbbr => era_names(locale, |era| era.abbr),
		NameList::EraName => era_names(locale, |era| era.name),
		NameList::EraNarrow => era_names(locale, |era| era.narrow),
	}
}

fn strip_name<'t>(text: &'t str, name: &str) -> Option<&'t str> {
	text.strip_prefix(name)
		.or_else(|| text.strip_prefix(name.to_lowercase().as_str()))
		.or_else(|| text.strip_prefix(name.to_uppercase().as_str()))
}

fn read_names<'t>(list: NameList, locale: &Locale, text: &'t str) -> Vec<(NameValue, &'t str)> {
	let mut found: Vec<(NameValue, &str)> = name_entries(locale, list)
		.into_iter()
		.filter(|(name, _)| !name.is_empty())
		.filter_map(|(name, value)| Some((value, strip_name(text, name)?)))
		.collect();

	found.sort_by_key(|(_, rest)| rest.len());

	found
}

fn named(fields: Fields, value: NameValue) -> Fields {
	match value {
		NameValue::Month(month) => Fields {
			month: Some(month),
			..fields
		},
		NameValue::Weekday(weekday) => Fields {
			weekday: Some(weekday),
			..fields
		},
		NameValue::Meridiem(label) => Fields {
			meridiem: Some(label),
			..fields
		},
		NameValue::Era(era) => Fields {
			era: Some(era),
			..fields
		},
	}
}

fn read_offset(text: &str, colon: bool) -> Option<&str> {
	let rest = text.strip_prefix(OFFSET_SIGNS)?;
	let (_, rest) = digit_run(rest, OFFSET_PART_WIDTH)?;
	let rest = if colon { rest.strip_prefix(':')? } else { rest };

	digit_run(rest, OFFSET_PART_WIDTH).map(|(_, rest)| rest)
}

fn read_signed(text: &str, read: Digits) -> Vec<(i64, &str)> {
	let (sign, digits) = match text.strip_prefix('-') {
		Some(rest) => (-1, rest),
		None => (1, text.strip_prefix('+').unwrap_or(text)),
	};

	(read.min..=read.max)
		.rev()
		.filter_map(|width| {
			let (value, rest) = digit_run(digits, width)?;

			Some((sign * value, rest))
		})
		.collect()
}

fn read_segments(
	parts: &[Segment<'_>],
	text: &str,
	fields: Fields,
	locale: &Locale,
) -> Option<Fields> {
	let Some((segment, tail)) = parts.split_first() else {
		return text.is_empty().then_some(fields);
	};

	match segment {
		Segment::Literal(literal) | Segment::Escaped(literal) => {
			read_segments(tail, text.strip_prefix(literal)?, fields, locale)
		}
		Segment::Token(token) => match spec_of(*token).read? {
			Read::Digits(read) => (read.min..=read.max).rev().find_map(|width| {
				let (value, rest) = digit_run(text, width)?;

				read_segments(tail, rest, fields.with(read.field, value), locale)
			}),
			Read::Signed(read) => read_signed(text, read)
				.into_iter()
				.find_map(|(value, rest)| {
					read_segments(tail, rest, fields.with(read.field, value), locale)
				}),
			Read::Ordinal(read) => (read.min..=read.max).rev().find_map(|width| {
				let (value, after) = digit_run(text, width)?;

				ordinal_suffix_ends(after).into_iter().find_map(|end| {
					read_segments(tail, &after[end..], fields.with(read.field, value), locale)
				})
			}),
			Read::Name(list) => read_names(list, locale, text)
				.into_iter()
				.find_map(|(value, rest)| read_segments(tail, rest, named(fields, value), locale)),
			Read::Offset(colon) => read_segments(tail, read_offset(text, colon)?, fields, locale),
			Read::Nothing => read_segments(tail, text, fields, locale),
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

pub fn parse_date(text: &str, pattern: &str, locale: &Locale) -> Option<i64> {
	let expanded = expand_format(effective_pattern(pattern, locale), locale);
	let parts = name_segments(segments(&expanded));
	let read = read_segments(
		&parts,
		&latin_symbols(text, locale),
		Fields::default(),
		locale,
	)?;

	resolve(read, locale)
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
