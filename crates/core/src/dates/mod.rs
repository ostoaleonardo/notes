mod constants;
mod parse;

pub use parse::{adjacent_title, parse_date};

pub use constants::{
	DEFAULT_DATE_FORMAT, DEFAULT_TIME_FORMAT, MERIDIEM_COUNT, MONTH_COUNT, NAMES_LEN, PARTS_LEN,
	WEEKDAY_COUNT,
};

use crate::names::{has_illegal_chars, is_clean_name, sanitize_filename};
use constants::{
	ESCAPE_CLOSE, ESCAPE_OPEN, HOURS_PER_HALF_DAY, NOON_HOUR, PAD_WIDTH, PATH_SEPARATOR,
	SHAPE_TOKEN, YEAR_SHORT_MODULUS, YEAR_WIDTH, issue,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Moment {
	pub year: i32,
	pub month: u32,
	pub day: u32,
	pub hour: u32,
	pub minute: u32,
	pub second: u32,
	pub weekday: u32,
}

impl Moment {
	pub fn from_parts(parts: &[i32]) -> Option<Self> {
		let [year, month, day, hour, minute, second, weekday] =
			<[i32; PARTS_LEN]>::try_from(parts).ok()?;
		let month = u32::try_from(month).ok().filter(|m| (1..=12).contains(m))?;
		let day = u32::try_from(day).ok().filter(|d| (1..=31).contains(d))?;
		let hour = u32::try_from(hour).ok().filter(|h| *h < 24)?;
		let minute = u32::try_from(minute).ok().filter(|m| *m < 60)?;
		let second = u32::try_from(second).ok().filter(|s| *s < 60)?;
		let weekday = u32::try_from(weekday).ok().filter(|w| *w < 7)?;

		Some(Self {
			year,
			month,
			day,
			hour,
			minute,
			second,
			weekday,
		})
	}
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct DateNames {
	pub months_long: Vec<String>,
	pub months_short: Vec<String>,
	pub weekdays_long: Vec<String>,
	pub weekdays_short: Vec<String>,
	pub meridiems: Vec<String>,
}

impl DateNames {
	pub fn from_list(names: &[String]) -> Option<Self> {
		if names.len() != NAMES_LEN {
			return None;
		}

		let (months_long, rest) = names.split_at(MONTH_COUNT);
		let (months_short, rest) = rest.split_at(MONTH_COUNT);
		let (weekdays_long, rest) = rest.split_at(WEEKDAY_COUNT);
		let (weekdays_short, meridiems) = rest.split_at(WEEKDAY_COUNT);

		Some(Self {
			months_long: months_long.to_vec(),
			months_short: months_short.to_vec(),
			weekdays_long: weekdays_long.to_vec(),
			weekdays_short: weekdays_short.to_vec(),
			meridiems: meridiems.to_vec(),
		})
	}
}

#[derive(Clone, Copy)]
enum Token {
	Year,
	YearShort,
	MonthLong,
	MonthShort,
	MonthPadded,
	Month,
	DayPadded,
	Day,
	WeekdayLong,
	WeekdayShort,
	Weekday,
	Hour24Padded,
	Hour24,
	Hour12Padded,
	Hour12,
	MinutePadded,
	Minute,
	SecondPadded,
	Second,
	MeridiemUpper,
	MeridiemLower,
}

const TOKENS: [(&str, Token); 21] = [
	("YYYY", Token::Year),
	("YY", Token::YearShort),
	("MMMM", Token::MonthLong),
	("MMM", Token::MonthShort),
	("MM", Token::MonthPadded),
	("M", Token::Month),
	("DD", Token::DayPadded),
	("D", Token::Day),
	("dddd", Token::WeekdayLong),
	("ddd", Token::WeekdayShort),
	("d", Token::Weekday),
	("HH", Token::Hour24Padded),
	("H", Token::Hour24),
	("hh", Token::Hour12Padded),
	("h", Token::Hour12),
	("mm", Token::MinutePadded),
	("m", Token::Minute),
	("ss", Token::SecondPadded),
	("s", Token::Second),
	("A", Token::MeridiemUpper),
	("a", Token::MeridiemLower),
];

fn padded(value: u32) -> String {
	format!("{value:0PAD_WIDTH$}")
}

fn name(list: &[String], index: usize) -> &str {
	list.get(index).map_or("", String::as_str)
}

fn half_day_hour(hour: u32) -> u32 {
	match hour % HOURS_PER_HALF_DAY {
		0 => HOURS_PER_HALF_DAY,
		other => other,
	}
}

fn render(token: Token, moment: &Moment, names: &DateNames) -> String {
	let month = (moment.month - 1) as usize;
	let weekday = moment.weekday as usize;
	let afternoon = usize::from(moment.hour >= NOON_HOUR);

	match token {
		Token::Year => format!("{:0YEAR_WIDTH$}", moment.year),
		Token::YearShort => padded(moment.year.rem_euclid(YEAR_SHORT_MODULUS) as u32),
		Token::MonthLong => name(&names.months_long, month).to_string(),
		Token::MonthShort => name(&names.months_short, month).to_string(),
		Token::MonthPadded => padded(moment.month),
		Token::Month => moment.month.to_string(),
		Token::DayPadded => padded(moment.day),
		Token::Day => moment.day.to_string(),
		Token::WeekdayLong => name(&names.weekdays_long, weekday).to_string(),
		Token::WeekdayShort => name(&names.weekdays_short, weekday).to_string(),
		Token::Weekday => moment.weekday.to_string(),
		Token::Hour24Padded => padded(moment.hour),
		Token::Hour24 => moment.hour.to_string(),
		Token::Hour12Padded => padded(half_day_hour(moment.hour)),
		Token::Hour12 => half_day_hour(moment.hour).to_string(),
		Token::MinutePadded => padded(moment.minute),
		Token::Minute => moment.minute.to_string(),
		Token::SecondPadded => padded(moment.second),
		Token::Second => moment.second.to_string(),
		Token::MeridiemUpper => name(&names.meridiems, afternoon).to_uppercase(),
		Token::MeridiemLower => name(&names.meridiems, afternoon).to_string(),
	}
}

enum Segment<'a> {
	Token(Token),
	Literal(&'a str),
}

fn segments(pattern: &str) -> Vec<Segment<'_>> {
	let mut parts = Vec::new();
	let mut rest = pattern;

	while let Some(first) = rest.chars().next() {
		if first == ESCAPE_OPEN
			&& let Some(close) = rest.find(ESCAPE_CLOSE)
		{
			parts.push(Segment::Literal(&rest[first.len_utf8()..close]));
			rest = &rest[close + ESCAPE_CLOSE.len_utf8()..];
			continue;
		}

		match TOKENS.iter().find(|(text, _)| rest.starts_with(text)) {
			Some((text, token)) => {
				parts.push(Segment::Token(*token));
				rest = &rest[text.len()..];
			}
			None => {
				parts.push(Segment::Literal(&rest[..first.len_utf8()]));
				rest = &rest[first.len_utf8()..];
			}
		}
	}

	parts
}

pub fn format_date(moment: &Moment, pattern: &str, names: &DateNames) -> String {
	segments(pattern)
		.into_iter()
		.map(|segment| match segment {
			Segment::Token(token) => render(token, moment, names),
			Segment::Literal(text) => text.to_string(),
		})
		.collect()
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TitleFormatIssue {
	NoDateToken,
	InvalidChars,
	InvalidPath,
}

impl TitleFormatIssue {
	pub fn as_str(self) -> &'static str {
		match self {
			Self::NoDateToken => issue::NO_DATE_TOKEN,
			Self::InvalidChars => issue::INVALID_CHARS,
			Self::InvalidPath => issue::INVALID_PATH,
		}
	}
}

fn is_date_token(token: Token) -> bool {
	!matches!(
		token,
		Token::Hour24Padded
			| Token::Hour24
			| Token::Hour12Padded
			| Token::Hour12
			| Token::MinutePadded
			| Token::Minute
			| Token::SecondPadded
			| Token::Second
			| Token::MeridiemUpper
			| Token::MeridiemLower
	)
}

fn shape_of(parts: &[Segment]) -> String {
	parts
		.iter()
		.map(|segment| match segment {
			Segment::Literal(text) => (*text).to_string(),
			Segment::Token(_) => SHAPE_TOKEN.to_string(),
		})
		.collect()
}

pub fn check_title_format(pattern: &str) -> Option<TitleFormatIssue> {
	if pattern.trim().is_empty() {
		return None;
	}

	let parts = segments(pattern);
	let shape = shape_of(&parts);
	let names: Vec<&str> = shape.split(PATH_SEPARATOR).collect();

	if names.iter().any(|name| has_illegal_chars(name)) {
		return Some(TitleFormatIssue::InvalidChars);
	}

	if names.iter().any(|name| !is_clean_name(name)) {
		return Some(TitleFormatIssue::InvalidPath);
	}

	let has_date = parts
		.iter()
		.any(|segment| matches!(segment, Segment::Token(token) if is_date_token(*token)));

	(!has_date).then_some(TitleFormatIssue::NoDateToken)
}

pub fn split_title_path(formatted: &str) -> Vec<String> {
	formatted
		.split(PATH_SEPARATOR)
		.map(|part| sanitize_filename(part, ""))
		.collect()
}
