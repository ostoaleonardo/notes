use super::constants::{
	DAY_OF_YEAR_WIDTH, MAX_ERA_YEAR_DIGITS, MAX_FLEXIBLE_DIGITS, MAX_UNIX_MILLIS_DIGITS,
	MAX_UNIX_SECONDS_DIGITS, PAD_WIDTH, SHORT_YEAR_WIDTH, YEAR_WIDTH, YEAR_WIDTH_FIVE,
	YEAR_WIDTH_SIX,
};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Token {
	Year,
	YearPlain,
	YearFive,
	YearSigned,
	YearShort,
	MonthLong,
	MonthShort,
	MonthPadded,
	Month,
	MonthOrdinal,
	DayPadded,
	Day,
	DayOrdinal,
	WeekdayLong,
	WeekdayShort,
	WeekdayMin,
	WeekdayOrdinal,
	Weekday,
	IsoWeekday,
	Quarter,
	QuarterOrdinal,
	DayOfYearPadded,
	DayOfYear,
	DayOfYearOrdinal,
	EraAbbr,
	EraName,
	EraNarrow,
	EraYear(usize),
	EraYearOrdinal,
	Fraction(usize),
	Unix,
	UnixMillis,
	Offset,
	OffsetCompact,
	ZoneName,
	IsoWeek,
	IsoWeekPadded,
	IsoWeekOrdinal,
	Week,
	WeekPadded,
	WeekOrdinal,
	IsoWeekYear(usize),
	WeekYear(usize),
	LocaleWeekday,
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
	DayOfYear,
	Quarter,
	Hour24,
	Hour12,
	Hour1To24,
	Minute,
	Second,
	Fraction(usize),
	Week,
	IsoWeek,
	WeekYear,
	WeekYearShort,
	IsoWeekYear,
	IsoWeekYearShort,
	Weekday,
	IsoWeekday,
	LocaleWeekday,
	EraYear,
	UnixSeconds,
	UnixMillis,
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum NameList {
	MonthLong,
	MonthShort,
	WeekdayLong,
	WeekdayShort,
	WeekdayMin,
	Meridiem,
	EraAbbr,
	EraName,
	EraNarrow,
}

#[derive(Clone, Copy)]
pub(super) enum Read {
	Digits(Digits),
	Signed(Digits),
	Ordinal(Digits),
	Name(NameList),
	Offset(bool),
	Nothing,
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

const fn signed(field: Field, min: usize, max: usize) -> Option<Read> {
	Some(Read::Signed(Digits { field, min, max }))
}

const fn ordinal(field: Field, max: usize) -> Option<Read> {
	Some(Read::Ordinal(Digits { field, min: 1, max }))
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

pub(super) const TOKENS: [TokenSpec; 74] = [
	spec(
		"YYYYYY",
		Token::YearSigned,
		true,
		signed(Field::Year, YEAR_WIDTH_SIX, YEAR_WIDTH_SIX),
	),
	spec(
		"YYYYY",
		Token::YearFive,
		true,
		digits(Field::Year, YEAR_WIDTH_FIVE, YEAR_WIDTH_FIVE),
	),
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
	spec(
		"Y",
		Token::YearPlain,
		true,
		digits(Field::Year, YEAR_WIDTH, YEAR_WIDTH),
	),
	spec(
		"Mo",
		Token::MonthOrdinal,
		true,
		ordinal(Field::Month, MAX_FLEXIBLE_DIGITS),
	),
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
	spec(
		"DDDD",
		Token::DayOfYearPadded,
		true,
		digits(Field::DayOfYear, DAY_OF_YEAR_WIDTH, DAY_OF_YEAR_WIDTH),
	),
	spec(
		"DDDo",
		Token::DayOfYearOrdinal,
		true,
		ordinal(Field::DayOfYear, DAY_OF_YEAR_WIDTH),
	),
	spec(
		"DDD",
		Token::DayOfYear,
		true,
		digits(Field::DayOfYear, 1, DAY_OF_YEAR_WIDTH),
	),
	spec(
		"DD",
		Token::DayPadded,
		true,
		digits(Field::Day, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"Do",
		Token::DayOrdinal,
		true,
		ordinal(Field::Day, MAX_FLEXIBLE_DIGITS),
	),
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
	spec("dd", Token::WeekdayMin, true, name(NameList::WeekdayMin)),
	spec(
		"do",
		Token::WeekdayOrdinal,
		true,
		ordinal(Field::Weekday, 1),
	),
	spec("d", Token::Weekday, true, digits(Field::Weekday, 1, 1)),
	spec(
		"E",
		Token::IsoWeekday,
		true,
		digits(Field::IsoWeekday, 1, 1),
	),
	spec(
		"Qo",
		Token::QuarterOrdinal,
		true,
		ordinal(Field::Quarter, 1),
	),
	spec("Q", Token::Quarter, true, digits(Field::Quarter, 1, 1)),
	spec("NNNNN", Token::EraNarrow, true, name(NameList::EraNarrow)),
	spec("NNNN", Token::EraName, true, name(NameList::EraName)),
	spec("NNN", Token::EraAbbr, true, name(NameList::EraAbbr)),
	spec("NN", Token::EraAbbr, true, name(NameList::EraAbbr)),
	spec("N", Token::EraAbbr, true, name(NameList::EraAbbr)),
	spec(
		"yyyy",
		Token::EraYear(4),
		true,
		digits(Field::EraYear, 4, MAX_ERA_YEAR_DIGITS),
	),
	spec(
		"yyy",
		Token::EraYear(3),
		true,
		digits(Field::EraYear, 3, MAX_ERA_YEAR_DIGITS),
	),
	spec(
		"yy",
		Token::EraYear(2),
		true,
		digits(Field::EraYear, 2, MAX_ERA_YEAR_DIGITS),
	),
	spec(
		"yo",
		Token::EraYearOrdinal,
		true,
		ordinal(Field::EraYear, MAX_ERA_YEAR_DIGITS),
	),
	spec(
		"y",
		Token::EraYear(1),
		true,
		digits(Field::EraYear, 1, MAX_ERA_YEAR_DIGITS),
	),
	spec(
		"SSSSSSSSS",
		Token::Fraction(9),
		false,
		digits(Field::Fraction(9), 9, 9),
	),
	spec(
		"SSSSSSSS",
		Token::Fraction(8),
		false,
		digits(Field::Fraction(8), 8, 8),
	),
	spec(
		"SSSSSSS",
		Token::Fraction(7),
		false,
		digits(Field::Fraction(7), 7, 7),
	),
	spec(
		"SSSSSS",
		Token::Fraction(6),
		false,
		digits(Field::Fraction(6), 6, 6),
	),
	spec(
		"SSSSS",
		Token::Fraction(5),
		false,
		digits(Field::Fraction(5), 5, 5),
	),
	spec(
		"SSSS",
		Token::Fraction(4),
		false,
		digits(Field::Fraction(4), 4, 4),
	),
	spec(
		"SSS",
		Token::Fraction(3),
		false,
		digits(Field::Fraction(3), 3, 3),
	),
	spec(
		"SS",
		Token::Fraction(2),
		false,
		digits(Field::Fraction(2), 2, 2),
	),
	spec(
		"S",
		Token::Fraction(1),
		false,
		digits(Field::Fraction(1), 1, 1),
	),
	spec(
		"X",
		Token::Unix,
		true,
		signed(Field::UnixSeconds, 1, MAX_UNIX_SECONDS_DIGITS),
	),
	spec(
		"x",
		Token::UnixMillis,
		true,
		signed(Field::UnixMillis, 1, MAX_UNIX_MILLIS_DIGITS),
	),
	spec("zz", Token::ZoneName, false, Some(Read::Nothing)),
	spec("z", Token::ZoneName, false, Some(Read::Nothing)),
	spec("ZZ", Token::OffsetCompact, false, Some(Read::Offset(false))),
	spec("Z", Token::Offset, false, Some(Read::Offset(true))),
	spec(
		"GGGGG",
		Token::IsoWeekYear(5),
		true,
		digits(Field::IsoWeekYear, 5, 5),
	),
	spec(
		"GGGG",
		Token::IsoWeekYear(4),
		true,
		digits(Field::IsoWeekYear, 4, 4),
	),
	spec(
		"GG",
		Token::IsoWeekYear(2),
		true,
		digits(Field::IsoWeekYearShort, 2, 2),
	),
	spec(
		"ggggg",
		Token::WeekYear(5),
		true,
		digits(Field::WeekYear, 5, 5),
	),
	spec(
		"gggg",
		Token::WeekYear(4),
		true,
		digits(Field::WeekYear, 4, 4),
	),
	spec(
		"gg",
		Token::WeekYear(2),
		true,
		digits(Field::WeekYearShort, 2, 2),
	),
	spec(
		"WW",
		Token::IsoWeekPadded,
		true,
		digits(Field::IsoWeek, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"Wo",
		Token::IsoWeekOrdinal,
		true,
		ordinal(Field::IsoWeek, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"W",
		Token::IsoWeek,
		true,
		digits(Field::IsoWeek, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"ww",
		Token::WeekPadded,
		true,
		digits(Field::Week, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"wo",
		Token::WeekOrdinal,
		true,
		ordinal(Field::Week, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"w",
		Token::Week,
		true,
		digits(Field::Week, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"e",
		Token::LocaleWeekday,
		true,
		digits(Field::LocaleWeekday, 1, 1),
	),
	spec(
		"kk",
		Token::Hour1To24Padded,
		false,
		digits(Field::Hour1To24, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"k",
		Token::Hour1To24,
		false,
		digits(Field::Hour1To24, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"HH",
		Token::Hour24Padded,
		false,
		digits(Field::Hour24, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"H",
		Token::Hour24,
		false,
		digits(Field::Hour24, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"hh",
		Token::Hour12Padded,
		false,
		digits(Field::Hour12, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"h",
		Token::Hour12,
		false,
		digits(Field::Hour12, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"mm",
		Token::MinutePadded,
		false,
		digits(Field::Minute, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"m",
		Token::Minute,
		false,
		digits(Field::Minute, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec(
		"ss",
		Token::SecondPadded,
		false,
		digits(Field::Second, PAD_WIDTH, PAD_WIDTH),
	),
	spec(
		"s",
		Token::Second,
		false,
		digits(Field::Second, 1, MAX_FLEXIBLE_DIGITS),
	),
	spec("A", Token::MeridiemUpper, false, name(NameList::Meridiem)),
	spec("a", Token::MeridiemLower, false, name(NameList::Meridiem)),
];

pub(super) fn spec_of(token: Token) -> &'static TokenSpec {
	TOKENS
		.iter()
		.find(|spec| spec.token == token)
		.expect("every token has a spec")
}
