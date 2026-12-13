use super::constants::{DEFAULT_LOCALE_CODE, LOCALE_CODE_SEPARATORS};
use super::locales::LOCALES;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum MonthContext {
	None,
	AfterDay,
	AfterDayDot,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Era {
	pub since: i32,
	pub until: i32,
	pub offset: i32,
	pub name: &'static str,
	pub narrow: &'static str,
	pub abbr: &'static str,
}

#[derive(Debug, PartialEq, Eq)]
pub struct Locale {
	pub code: &'static str,
	pub months_long: [&'static str; 12],
	pub months_long_format: [&'static str; 12],
	pub months_short: [&'static str; 12],
	pub months_short_format: [&'static str; 12],
	pub weekdays_long: [&'static str; 7],
	pub weekdays_short: [&'static str; 7],
	pub meridiem_lower: [&'static str; 24],
	pub meridiem_upper: [&'static str; 24],
	pub ordinal_day: [&'static str; 31],
	pub ordinal_month: [&'static str; 12],
	pub ordinal_quarter: [&'static str; 4],
	pub ordinal_weekday: [&'static str; 7],
	pub ordinal_day_of_year: [&'static str; 366],
	pub weekdays_min: [&'static str; 7],
	pub long_formats: [&'static str; 10],
	pub week_dow: i32,
	pub week_doy: i32,
	pub ordinal_week: [&'static str; 53],
	pub ordinal_iso_week: [&'static str; 53],
	pub ordinal_era_year: [&'static str; 200],
	pub eras: &'static [Era],
	pub digits: Option<&'static str>,
	pub comma: Option<&'static str>,
	pub month_context: MonthContext,
}

fn find(code: &str) -> Option<&'static Locale> {
	LOCALES.iter().find(|locale| locale.code == code)
}

pub fn locale_for(language: &str) -> &'static Locale {
	let base = language
		.split(LOCALE_CODE_SEPARATORS)
		.next()
		.unwrap_or_default();

	find(language)
		.or_else(|| find(base))
		.or_else(|| find(DEFAULT_LOCALE_CODE))
		.expect("the default locale is part of the generated data")
}
