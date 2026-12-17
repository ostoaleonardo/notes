mod constants;
mod locale;
mod locales;
mod long_format;
mod parse;
mod resolve;
mod tokens;

pub use locale::{Era, Locale, MonthContext, locale_for};
use long_format::expand_format;
pub use parse::{adjacent_title, parse_date};
use tokens::{TOKENS, Token, spec_of};

pub use constants::{DEFAULT_DATE_FORMAT, DEFAULT_TIME_FORMAT, PARTS_LEN};

use crate::names::{has_illegal_chars, is_clean_name, sanitize_filename};
use constants::{
	ASCII_COMMA, CENTURY, CENTURY_YEARS, CIVIL_EPOCH_SHIFT, CIVIL_ERA_YEARS, CIVIL_MONTH_BIAS,
	CIVIL_MONTH_DAYS, CIVIL_MONTH_SPAN, DAY_OF_YEAR_WIDTH, DAYS_IN_COMMON_YEAR, DAYS_IN_LEAP_YEAR,
	DAYS_IN_MONTH, DAYS_PER_ERA, DAYS_PER_WEEK, DAYS_PER_YEAR, DECIMAL_RADIX, EPOCH_WEEKDAY,
	ERA_ORDINAL_LEN, ERA_ORDINAL_PERIOD, ESCAPE_CLOSE, ESCAPE_OPEN, FEBRUARY, HOURS_PER_DAY,
	HOURS_PER_HALF_DAY, ISO_SUNDAY, ISO_WEEK_DOW, ISO_WEEK_DOY, LEAP_CENTURY_CYCLE, LEAP_CYCLE,
	LEAP_CYCLE_YEARS, MARCH_SHIFT, MAX_OFFSET_MINUTES, MAX_PLAIN_YEAR, MILLIS_PER_SECOND,
	MILLIS_PER_SECOND_WIDE, MILLISECOND_DIGITS, MINUTES_PER_HOUR, MONTH_KEY_FACTOR,
	MONTHS_PER_QUARTER, MONTHS_PER_YEAR, OFFSET_SEPARATOR, PAD_WIDTH, PATH_SEPARATOR,
	SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MINUTE, SHAPE_TOKEN, SUNDAY, YEAR_KEY_FACTOR,
	YEAR_SHORT_MODULUS, YEAR_WIDTH, YEAR_WIDTH_FIVE, YEAR_WIDTH_SIX, issue,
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
	pub millisecond: u32,
	pub offset: i32,
}

impl Moment {
	pub fn from_parts(parts: &[i32]) -> Option<Self> {
		let [
			year,
			month,
			day,
			hour,
			minute,
			second,
			weekday,
			millisecond,
			offset,
		] = <[i32; PARTS_LEN]>::try_from(parts).ok()?;
		let month = u32::try_from(month).ok().filter(|m| (1..=12).contains(m))?;
		let day = u32::try_from(day).ok().filter(|d| (1..=31).contains(d))?;
		let hour = u32::try_from(hour).ok().filter(|h| *h < 24)?;
		let minute = u32::try_from(minute).ok().filter(|m| *m < 60)?;
		let second = u32::try_from(second).ok().filter(|s| *s < 60)?;
		let weekday = u32::try_from(weekday).ok().filter(|w| *w < 7)?;
		let millisecond = u32::try_from(millisecond)
			.ok()
			.filter(|ms| *ms < MILLIS_PER_SECOND)?;
		let offset = Some(offset).filter(|minutes| minutes.abs() <= MAX_OFFSET_MINUTES)?;

		Some(Self {
			year,
			month,
			day,
			hour,
			minute,
			second,
			weekday,
			millisecond,
			offset,
		})
	}
}

fn padded(value: u32) -> String {
	format!("{value:0PAD_WIDTH$}")
}

fn plain_year(year: i32) -> String {
	if year > MAX_PLAIN_YEAR {
		format!("+{year}")
	} else {
		format!("{year:0YEAR_WIDTH$}")
	}
}

fn signed_year(year: i32) -> String {
	let sign = if year < 0 { '-' } else { '+' };

	format!("{sign}{:0YEAR_WIDTH_SIX$}", year.unsigned_abs())
}

fn iso_weekday(weekday: u32) -> u32 {
	if weekday == SUNDAY {
		ISO_SUNDAY
	} else {
		weekday
	}
}

fn quarter(month: u32) -> u32 {
	(month - 1) / MONTHS_PER_QUARTER + 1
}

fn hour_1_to_24(hour: u32) -> u32 {
	if hour == 0 { HOURS_PER_DAY } else { hour }
}

pub(super) fn is_leap_year(year: i32) -> bool {
	year % LEAP_CYCLE == 0 && (year % CENTURY != 0 || year % LEAP_CENTURY_CYCLE == 0)
}

fn day_of_year(moment: &Moment) -> u32 {
	let leap = u32::from(is_leap_year(moment.year) && moment.month > FEBRUARY);
	let before: u32 = DAYS_IN_MONTH[..moment.month as usize - 1].iter().sum();

	before + leap + moment.day
}

fn era_key(moment: &Moment) -> i32 {
	moment.year * YEAR_KEY_FACTOR + moment.month as i32 * MONTH_KEY_FACTOR + moment.day as i32
}

fn era_of<'a>(moment: &Moment, locale: &'a Locale) -> Option<&'a Era> {
	let key = era_key(moment);

	locale.eras.iter().find(|era| {
		(era.since <= key && key <= era.until) || (era.until <= key && key <= era.since)
	})
}

fn era_year(moment: &Moment, locale: &Locale) -> i32 {
	let Some(era) = era_of(moment, locale) else {
		return moment.year;
	};

	let direction = if era.since <= era.until { 1 } else { -1 };

	(moment.year - era.since.div_euclid(YEAR_KEY_FACTOR)) * direction + era.offset
}

fn era_ordinal(year: i32, locale: &Locale) -> String {
	let number = year.unsigned_abs() as usize;

	if number < ERA_ORDINAL_LEN {
		return locale.ordinal_era_year[number].to_string();
	}

	let index = ERA_ORDINAL_PERIOD + number % ERA_ORDINAL_PERIOD;
	let suffix = locale.ordinal_era_year[index]
		.strip_prefix(&index.to_string())
		.unwrap_or_default();

	format!("{year}{suffix}")
}

fn days_from_civil(year: i32, month: u32, day: u32) -> i64 {
	let year = i64::from(year) - i64::from(month <= FEBRUARY);
	let era = year.div_euclid(CIVIL_ERA_YEARS);
	let year_of_era = year.rem_euclid(CIVIL_ERA_YEARS);
	let shifted_month = (i64::from(month) + MARCH_SHIFT) % MONTHS_PER_YEAR;
	let day_of_year = (CIVIL_MONTH_DAYS * shifted_month + CIVIL_MONTH_BIAS) / CIVIL_MONTH_SPAN
		+ i64::from(day)
		- 1;
	let day_of_era = year_of_era * DAYS_PER_YEAR + year_of_era / LEAP_CYCLE_YEARS
		- year_of_era / CENTURY_YEARS
		+ day_of_year;

	era * DAYS_PER_ERA + day_of_era - CIVIL_EPOCH_SHIFT
}

fn epoch_millis(moment: &Moment) -> i64 {
	let seconds = days_from_civil(moment.year, moment.month, moment.day) * SECONDS_PER_DAY
		+ i64::from(moment.hour) * SECONDS_PER_HOUR
		+ i64::from(moment.minute) * SECONDS_PER_MINUTE
		+ i64::from(moment.second)
		- i64::from(moment.offset) * SECONDS_PER_MINUTE;

	seconds * MILLIS_PER_SECOND_WIDE + i64::from(moment.millisecond)
}

fn offset_text(offset: i32, separator: &str) -> String {
	let sign = if offset < 0 { '-' } else { '+' };
	let minutes = offset.unsigned_abs();

	format!(
		"{sign}{:0PAD_WIDTH$}{separator}{:0PAD_WIDTH$}",
		minutes / MINUTES_PER_HOUR,
		minutes % MINUTES_PER_HOUR
	)
}

fn fraction(millisecond: u32, digits: usize) -> String {
	let value = if digits <= MILLISECOND_DIGITS {
		millisecond / 10_u32.pow((MILLISECOND_DIGITS - digits) as u32)
	} else {
		millisecond * 10_u32.pow((digits - MILLISECOND_DIGITS) as u32)
	};

	format!("{value:0digits$}")
}

fn weekday_of(year: i32, month: u32, day: u32) -> i32 {
	(days_from_civil(year, month, day) + EPOCH_WEEKDAY).rem_euclid(DAYS_PER_WEEK) as i32
}

pub(super) fn days_in_year(year: i32) -> i32 {
	if is_leap_year(year) {
		DAYS_IN_LEAP_YEAR
	} else {
		DAYS_IN_COMMON_YEAR
	}
}

pub(super) fn first_week_offset(year: i32, dow: i32, doy: i32) -> i32 {
	let first_day = DAYS_PER_WEEK as i32 + dow - doy;
	let weekday = weekday_of(year, 1, first_day.max(1) as u32);
	let local_weekday = (DAYS_PER_WEEK as i32 + weekday - dow).rem_euclid(DAYS_PER_WEEK as i32);

	-local_weekday + first_day - 1
}

fn weeks_in_year(year: i32, dow: i32, doy: i32) -> i32 {
	let offset = first_week_offset(year, dow, doy);
	let next = first_week_offset(year + 1, dow, doy);

	(days_in_year(year) - offset + next) / DAYS_PER_WEEK as i32
}

fn week_of_year(moment: &Moment, dow: i32, doy: i32) -> (i32, i32) {
	let offset = first_week_offset(moment.year, dow, doy);
	let week = (day_of_year(moment) as i32 - offset - 1).div_euclid(DAYS_PER_WEEK as i32) + 1;

	if week < 1 {
		let year = moment.year - 1;

		return (week + weeks_in_year(year, dow, doy), year);
	}

	let weeks = weeks_in_year(moment.year, dow, doy);

	if week > weeks {
		return (week - weeks, moment.year + 1);
	}

	(week, moment.year)
}

fn iso_week(moment: &Moment) -> (i32, i32) {
	week_of_year(moment, ISO_WEEK_DOW, ISO_WEEK_DOY)
}

fn locale_week(moment: &Moment, locale: &Locale) -> (i32, i32) {
	week_of_year(moment, locale.week_dow, locale.week_doy)
}

fn week_ordinal(table: &[&str; 53], week: i32) -> String {
	table[week as usize - 1].to_string()
}

fn week_year_text(year: i32, width: usize) -> String {
	let value = if width == PAD_WIDTH {
		year % YEAR_SHORT_MODULUS
	} else {
		year
	};

	format!("{value:0width$}")
}

fn half_day_hour(hour: u32) -> u32 {
	match hour % HOURS_PER_HALF_DAY {
		0 => HOURS_PER_HALF_DAY,
		other => other,
	}
}

fn render(token: Token, moment: &Moment, locale: &Locale, in_format: bool) -> String {
	let month = (moment.month - 1) as usize;
	let weekday = moment.weekday as usize;
	let (months_long, months_short) = if in_format {
		(&locale.months_long_format, &locale.months_short_format)
	} else {
		(&locale.months_long, &locale.months_short)
	};

	match token {
		Token::Year => format!("{:0YEAR_WIDTH$}", moment.year),
		Token::YearPlain => plain_year(moment.year),
		Token::YearFive => format!("{:0YEAR_WIDTH_FIVE$}", moment.year),
		Token::YearSigned => signed_year(moment.year),
		Token::YearShort => padded(moment.year.rem_euclid(YEAR_SHORT_MODULUS) as u32),
		Token::MonthLong => months_long[month].to_string(),
		Token::MonthShort => months_short[month].to_string(),
		Token::MonthPadded => padded(moment.month),
		Token::Month => moment.month.to_string(),
		Token::DayPadded => padded(moment.day),
		Token::Day => moment.day.to_string(),
		Token::DayOrdinal => locale.ordinal_day[(moment.day - 1) as usize].to_string(),
		Token::WeekdayLong => locale.weekdays_long[weekday].to_string(),
		Token::WeekdayShort => locale.weekdays_short[weekday].to_string(),
		Token::Weekday => moment.weekday.to_string(),
		Token::WeekdayMin => locale.weekdays_min[weekday].to_string(),
		Token::WeekdayOrdinal => locale.ordinal_weekday[weekday].to_string(),
		Token::IsoWeekday => iso_weekday(moment.weekday).to_string(),
		Token::Quarter => quarter(moment.month).to_string(),
		Token::QuarterOrdinal => {
			locale.ordinal_quarter[quarter(moment.month) as usize - 1].to_string()
		}
		Token::MonthOrdinal => locale.ordinal_month[month].to_string(),
		Token::DayOfYearPadded => format!("{:0DAY_OF_YEAR_WIDTH$}", day_of_year(moment)),
		Token::DayOfYear => day_of_year(moment).to_string(),
		Token::DayOfYearOrdinal => {
			locale.ordinal_day_of_year[day_of_year(moment) as usize - 1].to_string()
		}
		Token::EraAbbr => era_of(moment, locale)
			.map_or("", |era| era.abbr)
			.to_string(),
		Token::EraName => era_of(moment, locale)
			.map_or("", |era| era.name)
			.to_string(),
		Token::EraNarrow => era_of(moment, locale)
			.map_or("", |era| era.narrow)
			.to_string(),
		Token::EraYear(width) => format!("{:0width$}", era_year(moment, locale)),
		Token::EraYearOrdinal => era_ordinal(era_year(moment, locale), locale),
		Token::IsoWeek => iso_week(moment).0.to_string(),
		Token::IsoWeekPadded => format!("{:0PAD_WIDTH$}", iso_week(moment).0),
		Token::IsoWeekOrdinal => week_ordinal(&locale.ordinal_iso_week, iso_week(moment).0),
		Token::Week => locale_week(moment, locale).0.to_string(),
		Token::WeekPadded => format!("{:0PAD_WIDTH$}", locale_week(moment, locale).0),
		Token::WeekOrdinal => week_ordinal(&locale.ordinal_week, locale_week(moment, locale).0),
		Token::IsoWeekYear(width) => week_year_text(iso_week(moment).1, width),
		Token::WeekYear(width) => week_year_text(locale_week(moment, locale).1, width),
		Token::LocaleWeekday => ((moment.weekday as i32 + DAYS_PER_WEEK as i32 - locale.week_dow)
			% DAYS_PER_WEEK as i32)
			.to_string(),
		Token::Fraction(digits) => fraction(moment.millisecond, digits),
		Token::Unix => epoch_millis(moment)
			.div_euclid(MILLIS_PER_SECOND_WIDE)
			.to_string(),
		Token::UnixMillis => epoch_millis(moment).to_string(),
		Token::Offset => offset_text(moment.offset, OFFSET_SEPARATOR),
		Token::OffsetCompact => offset_text(moment.offset, ""),
		Token::ZoneName => String::new(),
		Token::Hour1To24Padded => padded(hour_1_to_24(moment.hour)),
		Token::Hour1To24 => hour_1_to_24(moment.hour).to_string(),
		Token::Hour24Padded => padded(moment.hour),
		Token::Hour24 => moment.hour.to_string(),
		Token::Hour12Padded => padded(half_day_hour(moment.hour)),
		Token::Hour12 => half_day_hour(moment.hour).to_string(),
		Token::MinutePadded => padded(moment.minute),
		Token::Minute => moment.minute.to_string(),
		Token::SecondPadded => padded(moment.second),
		Token::Second => moment.second.to_string(),
		Token::MeridiemUpper => locale.meridiem_upper[moment.hour as usize].to_string(),
		Token::MeridiemLower => locale.meridiem_lower[moment.hour as usize].to_string(),
	}
}

enum Segment<'a> {
	Token(Token),
	Literal(&'a str),
	Escaped(&'a str),
}

impl<'a> Segment<'a> {
	fn text(&self) -> Option<&'a str> {
		match self {
			Self::Literal(text) | Self::Escaped(text) => Some(text),
			Self::Token(_) => None,
		}
	}
}

fn segments(pattern: &str) -> Vec<Segment<'_>> {
	let mut parts = Vec::new();
	let mut rest = pattern;

	while let Some(first) = rest.chars().next() {
		if first == ESCAPE_OPEN
			&& let Some(close) = rest.find(ESCAPE_CLOSE)
		{
			parts.push(Segment::Escaped(&rest[first.len_utf8()..close]));
			rest = &rest[close + ESCAPE_CLOSE.len_utf8()..];
			continue;
		}

		match TOKENS.iter().find(|spec| rest.starts_with(spec.text)) {
			Some(spec) => {
				parts.push(Segment::Token(spec.token));
				rest = &rest[spec.text.len()..];
			}
			None => {
				parts.push(Segment::Literal(&rest[..first.len_utf8()]));
				rest = &rest[first.len_utf8()..];
			}
		}
	}

	parts
}

fn is_day(segment: &Segment) -> bool {
	matches!(
		segment,
		Segment::Token(Token::Day | Token::DayPadded | Token::DayOrdinal)
	)
}

fn is_separator(segment: &Segment) -> bool {
	match segment {
		Segment::Escaped(_) => true,
		Segment::Literal(text) => text.chars().all(char::is_whitespace),
		Segment::Token(_) => false,
	}
}

fn month_in_format(parts: &[Segment], index: usize, context: MonthContext) -> bool {
	if context == MonthContext::None {
		return false;
	}

	let before = &parts[..index];
	let separators = before
		.iter()
		.rev()
		.take_while(|part| is_separator(part))
		.count();

	if separators == 0 {
		return false;
	}

	let rest = &before[..before.len() - separators];

	match (rest.last(), context) {
		(Some(day), _) if is_day(day) => true,
		(Some(Segment::Literal(".")), MonthContext::AfterDayDot) => {
			rest.len() >= 2 && is_day(&rest[rest.len() - 2])
		}
		_ => false,
	}
}

fn localize_symbols(text: String, locale: &Locale) -> String {
	text.chars()
		.map(|character| {
			if character == ASCII_COMMA
				&& let Some(comma) = locale.comma
			{
				return comma.to_string();
			}

			match (character.to_digit(DECIMAL_RADIX), locale.digits) {
				(Some(value), Some(digits)) => digits
					.chars()
					.nth(value as usize)
					.unwrap_or(character)
					.to_string(),
				_ => character.to_string(),
			}
		})
		.collect()
}

pub fn format_date(moment: &Moment, pattern: &str, locale: &Locale) -> String {
	let expanded = expand_format(pattern, locale);
	let parts = segments(&expanded);

	let text = parts
		.iter()
		.enumerate()
		.map(|(index, segment)| match segment {
			Segment::Token(token) => {
				let in_format = matches!(token, Token::MonthLong | Token::MonthShort)
					&& month_in_format(&parts, index, locale.month_context);

				render(*token, moment, locale, in_format)
			}
			Segment::Literal(text) | Segment::Escaped(text) => (*text).to_string(),
		})
		.collect();

	localize_symbols(text, locale)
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

fn shape_of(parts: &[Segment]) -> String {
	parts
		.iter()
		.map(|segment| match segment.text() {
			Some(text) => text.to_string(),
			None => SHAPE_TOKEN.to_string(),
		})
		.collect()
}

pub fn check_title_format(pattern: &str, locale: &Locale) -> Option<TitleFormatIssue> {
	if pattern.trim().is_empty() {
		return None;
	}

	let expanded = expand_format(pattern, locale);
	let parts = segments(&expanded);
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
		.any(|segment| matches!(segment, Segment::Token(token) if spec_of(*token).date));

	(!has_date).then_some(TitleFormatIssue::NoDateToken)
}

pub fn split_title_path(formatted: &str) -> Vec<String> {
	formatted
		.split(PATH_SEPARATOR)
		.map(|part| sanitize_filename(part, ""))
		.collect()
}
