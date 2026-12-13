use super::constants::{MAX_FLEXIBLE_DIGITS, PAD_WIDTH, SHORT_YEAR_WIDTH, YEAR_WIDTH};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Token {
	Year,
	YearShort,
	MonthLong,
	MonthShort,
	MonthPadded,
	Month,
	DayPadded,
	Day,
	DayOrdinal,
	WeekdayLong,
	WeekdayShort,
	Weekday,
	WeekdayMin,
	WeekdayOrdinal,
	IsoWeekday,
	Quarter,
	QuarterOrdinal,
	MonthOrdinal,
	DayOfYearPadded,
	DayOfYear,
	DayOfYearOrdinal,
	EraAbbr,
	EraName,
	EraNarrow,
	EraYear(usize),
	EraYearOrdinal,
	Fraction(usize),
	IsoWeek,
	IsoWeekPadded,
	IsoWeekOrdinal,
	Week,
	WeekPadded,
	WeekOrdinal,
	IsoWeekYear(usize),
	WeekYear(usize),
	LocaleWeekday,
	Unix,
	UnixMillis,
	Offset,
	OffsetCompact,
	Hour24Padded,
	Hour24,
	Hour1To24Padded,
	Hour1To24,
	Hour12Padded,
	Hour12,
	MinutePadded,
	Minute,
	SecondPadded,
	Second,
	MeridiemUpper,
	MeridiemLower,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Field {
	Year,
	YearShort,
	Month,
	Day,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum NameList {
	MonthLong,
	MonthShort,
	WeekdayLong,
	WeekdayShort,
}

#[derive(Clone, Copy)]
pub(super) enum Read {
	Digits(Digits),
	Name(NameList),
	Ordinal,
}

#[derive(Clone, Copy)]
pub(super) struct Digits {
	pub field: Field,
	pub min: usize,
	pub max: usize,
}

pub(super) struct TokenSpec {
	pub text: &'static str,
	pub token: Token,
	pub date: bool,
	pub read: Option<Read>,
}

const fn digits(field: Field, min: usize, max: usize) -> Option<Read> {
	Some(Read::Digits(Digits { field, min, max }))
}

const fn name(list: NameList) -> Option<Read> {
	Some(Read::Name(list))
}

const fn spec(text: &'static str, token: Token, date: bool, read: Option<Read>) -> TokenSpec {
	TokenSpec {
		text,
		token,
		date,
		read,
	}
}

pub(super) const TOKENS: [TokenSpec; 69] = [
	spec(
		"YYYY",
		Token::Year,
		true,
		digits(Field::Year, YEAR_WIDTH, YEAR_WIDTH),
	),
	spec(
		"YY",
		Token::YearShort,
		true,
		digits(Field::YearShort, SHORT_YEAR_WIDTH, SHORT_YEAR_WIDTH),
	),
	spec("Mo", Token::MonthOrdinal, true, None),
	spec("MMMM", Token::MonthLong, true, name(NameList::MonthLong)),
	spec("MMM", Token::MonthShort, true, name(NameList::MonthShort)),
	spec(
		"MM",
		Token::MonthPadded,
		true,
		digits(Field::Month, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"M",
		Token::Month,
		true,
		digits(Field::Month, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec("DDDD", Token::DayOfYearPadded, true, None),
	spec("DDDo", Token::DayOfYearOrdinal, true, None),
	spec("DDD", Token::DayOfYear, true, None),
	spec(
		"DD",
		Token::DayPadded,
		true,
		digits(Field::Day, PAD_WIDTH, PAD_WIDTH),
	),
	spec("Do", Token::DayOrdinal, true, Some(Read::Ordinal)),
	spec(
		"D",
		Token::Day,
		true,
		digits(Field::Day, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"dddd",
		Token::WeekdayLong,
		true,
		name(NameList::WeekdayLong),
	),
	spec(
		"ddd",
		Token::WeekdayShort,
		true,
		name(NameList::WeekdayShort),
	),
	spec("dd", Token::WeekdayMin, true, None),
	spec("do", Token::WeekdayOrdinal, true, None),
	spec("d", Token::Weekday, true, None),
	spec("E", Token::IsoWeekday, true, None),
	spec("Qo", Token::QuarterOrdinal, true, None),
	spec("Q", Token::Quarter, true, None),
	spec("NNNNN", Token::EraNarrow, true, None),
	spec("NNNN", Token::EraName, true, None),
	spec("NNN", Token::EraAbbr, true, None),
	spec("NN", Token::EraAbbr, true, None),
	spec("N", Token::EraAbbr, true, None),
	spec("yyyy", Token::EraYear(4), true, None),
	spec("yyy", Token::EraYear(3), true, None),
	spec("yy", Token::EraYear(2), true, None),
	spec("yo", Token::EraYearOrdinal, true, None),
	spec("y", Token::EraYear(1), true, None),
	spec("SSSSSSSSS", Token::Fraction(9), false, None),
	spec("SSSSSSSS", Token::Fraction(8), false, None),
	spec("SSSSSSS", Token::Fraction(7), false, None),
	spec("SSSSSS", Token::Fraction(6), false, None),
	spec("SSSSS", Token::Fraction(5), false, None),
	spec("SSSS", Token::Fraction(4), false, None),
	spec("SSS", Token::Fraction(3), false, None),
	spec("SS", Token::Fraction(2), false, None),
	spec("S", Token::Fraction(1), false, None),
	spec("X", Token::Unix, true, None),
	spec("x", Token::UnixMillis, true, None),
	spec("ZZ", Token::OffsetCompact, false, None),
	spec("Z", Token::Offset, false, None),
	spec("GGGGG", Token::IsoWeekYear(5), true, None),
	spec("GGGG", Token::IsoWeekYear(4), true, None),
	spec("GG", Token::IsoWeekYear(2), true, None),
	spec("ggggg", Token::WeekYear(5), true, None),
	spec("gggg", Token::WeekYear(4), true, None),
	spec("gg", Token::WeekYear(2), true, None),
	spec("WW", Token::IsoWeekPadded, true, None),
	spec("Wo", Token::IsoWeekOrdinal, true, None),
	spec("W", Token::IsoWeek, true, None),
	spec("ww", Token::WeekPadded, true, None),
	spec("wo", Token::WeekOrdinal, true, None),
	spec("w", Token::Week, true, None),
	spec("e", Token::LocaleWeekday, true, None),
	spec("kk", Token::Hour1To24Padded, false, None),
	spec("k", Token::Hour1To24, false, None),
	spec("HH", Token::Hour24Padded, false, None),
	spec("H", Token::Hour24, false, None),
	spec("hh", Token::Hour12Padded, false, None),
	spec("h", Token::Hour12, false, None),
	spec("mm", Token::MinutePadded, false, None),
	spec("m", Token::Minute, false, None),
	spec("ss", Token::SecondPadded, false, None),
	spec("s", Token::Second, false, None),
	spec("A", Token::MeridiemUpper, false, None),
	spec("a", Token::MeridiemLower, false, None),
];

pub(super) fn spec_of(token: Token) -> &'static TokenSpec {
	TOKENS
		.iter()
		.find(|spec| spec.token == token)
		.expect("every token has a spec")
}
