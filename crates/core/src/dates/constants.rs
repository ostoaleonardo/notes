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
pub const DECIMAL_RADIX: u32 = 10;
pub const HOURS_PER_HALF_DAY: u32 = 12;
pub const YEAR_SHORT_MODULUS: i32 = 100;
pub const PAD_WIDTH: usize = 2;
pub const YEAR_WIDTH: usize = 4;

pub const PARTS_LEN: usize = 7;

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
