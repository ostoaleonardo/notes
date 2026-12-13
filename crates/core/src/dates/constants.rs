pub const DEFAULT_DATE_FORMAT: &str = "YYYY-MM-DD";
pub const DEFAULT_TIME_FORMAT: &str = "HH:mm";

pub const ESCAPE_OPEN: char = '[';
pub const ESCAPE_CLOSE: char = ']';

pub const DEFAULT_LOCALE_CODE: &str = "en";
pub const LOCALE_CODE_SEPARATORS: [char; 2] = ['-', '_'];

pub const MONTH_COUNT: usize = 12;
pub const ASCII_COMMA: char = ',';
pub const DAYS_IN_MONTH: [u32; 12] = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
pub const FEBRUARY: u32 = 2;
pub const MONTHS_PER_QUARTER: u32 = 3;
pub const HOURS_PER_DAY: u32 = 24;
pub const SUNDAY: u32 = 0;
pub const ISO_SUNDAY: u32 = 7;
pub const LEAP_CYCLE: i32 = 4;
pub const CENTURY: i32 = 100;
pub const LEAP_CENTURY_CYCLE: i32 = 400;
pub const DAY_OF_YEAR_WIDTH: usize = 3;
pub const ERA_ORDINAL_LEN: usize = 200;
pub const ERA_ORDINAL_PERIOD: usize = 100;
pub const DAYS_PER_WEEK: i64 = 7;
pub const EPOCH_WEEKDAY: i64 = 4;
pub const DAYS_IN_COMMON_YEAR: i32 = 365;
pub const DAYS_IN_LEAP_YEAR: i32 = 366;
pub const ISO_WEEK_DOW: i32 = 1;
pub const ISO_WEEK_DOY: i32 = 4;
pub const LONG_FORMAT_KEYS: [&str; 10] = [
	"LTS", "LT", "LLLL", "LLL", "LL", "L", "llll", "lll", "ll", "l",
];
pub const MAX_LONG_FORMAT_PASSES: usize = 6;
pub const MAX_PLAIN_YEAR: i32 = 9999;
pub const YEAR_WIDTH_FIVE: usize = 5;
pub const YEAR_WIDTH_SIX: usize = 6;
pub const MAX_ERA_YEAR_DIGITS: usize = 4;
pub const MAX_UNIX_SECONDS_DIGITS: usize = 12;
pub const MAX_UNIX_MILLIS_DIGITS: usize = 15;
pub const SHORT_YEAR_PIVOT: i32 = 68;
pub const SHORT_YEAR_PIVOT_BASE: i32 = 1900;
pub const MILLIS_PER_DAY: i64 = 86_400_000;
pub const MINUTES_PER_HOUR_WIDE: i64 = 60;
pub const DECIMAL_RADIX: u32 = 10;
pub const HOURS_PER_HALF_DAY: u32 = 12;
pub const YEAR_SHORT_MODULUS: i32 = 100;
pub const PAD_WIDTH: usize = 2;
pub const YEAR_WIDTH: usize = 4;

pub const PARTS_LEN: usize = 9;
pub const MAX_OFFSET_MINUTES: i32 = 24 * 60;
pub const MILLIS_PER_SECOND: u32 = 1000;
pub const MILLIS_PER_SECOND_WIDE: i64 = 1000;
pub const MILLISECOND_DIGITS: usize = 3;
pub const SECONDS_PER_MINUTE: i64 = 60;
pub const SECONDS_PER_HOUR: i64 = 3600;
pub const SECONDS_PER_DAY: i64 = 86_400;
pub const MINUTES_PER_HOUR: u32 = 60;
pub const OFFSET_SEPARATOR: &str = ":";
pub const MONTHS_PER_YEAR: i64 = 12;
pub const MARCH_SHIFT: i64 = 9;
pub const CIVIL_ERA_YEARS: i64 = 400;
pub const CIVIL_MONTH_DAYS: i64 = 153;
pub const CIVIL_MONTH_BIAS: i64 = 2;
pub const CIVIL_MONTH_SPAN: i64 = 5;
pub const DAYS_PER_YEAR: i64 = 365;
pub const LEAP_CYCLE_YEARS: i64 = 4;
pub const CENTURY_YEARS: i64 = 100;
pub const DAYS_PER_ERA: i64 = 146_097;
pub const CIVIL_EPOCH_SHIFT: i64 = 719_468;

pub const PATH_SEPARATOR: char = '/';
pub const SHAPE_TOKEN: char = 'x';

pub mod issue {
	pub const NO_DATE_TOKEN: &str = "no_date_token";
	pub const INVALID_CHARS: &str = "invalid_chars";
	pub const INVALID_PATH: &str = "invalid_path";
}

pub const SHORT_YEAR_BASE: i32 = 2000;
pub const SHORT_YEAR_WIDTH: usize = 2;
pub const MAX_FLEXIBLE_DIGITS: usize = 2;
pub const MONTH_KEY_FACTOR: i32 = 100;
pub const YEAR_KEY_FACTOR: i32 = 10_000;
pub const MAX_DAY: u32 = 31;
pub const MAX_ORDINAL_SUFFIX_CHARS: usize = 3;
pub const ORDINAL_SUFFIX_MARKS: [char; 4] = ['.', 'º', 'ª', '°'];
pub const MAX_MONTH: u32 = 12;
