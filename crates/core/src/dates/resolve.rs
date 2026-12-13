use super::constants::{
	DAYS_IN_MONTH, DAYS_PER_WEEK, FEBRUARY, HOURS_PER_DAY, HOURS_PER_HALF_DAY, ISO_WEEK_DOW,
	ISO_WEEK_DOY, MAX_DAY, MAX_MONTH, MILLIS_PER_DAY, MILLIS_PER_SECOND_WIDE,
	MINUTES_PER_HOUR_WIDE, MONTH_KEY_FACTOR, MONTHS_PER_QUARTER, SECONDS_PER_MINUTE,
	SHORT_YEAR_BASE, SHORT_YEAR_PIVOT, SHORT_YEAR_PIVOT_BASE, YEAR_KEY_FACTOR,
};
use super::{Era, Locale, days_in_year, first_week_offset, is_leap_year};

#[derive(Clone, Copy, Default)]
pub(super) struct Fields {
	pub year: Option<i32>,
	pub month: Option<i32>,
	pub day: Option<i32>,
	pub day_of_year: Option<i32>,
	pub quarter: Option<i32>,
	pub hour24: Option<i32>,
	pub hour12: Option<i32>,
	pub hour_one_based: Option<i32>,
	pub meridiem: Option<&'static str>,
	pub minute: Option<i32>,
	pub second: Option<i32>,
	pub millisecond: Option<i32>,
	pub week: Option<i32>,
	pub iso_week: Option<i32>,
	pub week_year: Option<i32>,
	pub iso_week_year: Option<i32>,
	pub weekday: Option<i32>,
	pub iso_weekday: Option<i32>,
	pub locale_weekday: Option<i32>,
	pub era: Option<&'static Era>,
	pub era_year: Option<i32>,
	pub unix_millis: Option<i64>,
}

fn short_year(value: i32) -> i32 {
	if value > SHORT_YEAR_PIVOT {
		SHORT_YEAR_PIVOT_BASE + value
	} else {
		SHORT_YEAR_BASE + value
	}
}

fn in_range(value: Option<i32>, low: i32, high: i32) -> bool {
	value.is_none_or(|number| (low..=high).contains(&number))
}

fn era_based_year(fields: &Fields) -> Option<i32> {
	let year = fields.era_year?;

	match fields.era {
		Some(era) => {
			let direction = if era.since <= era.until { 1 } else { -1 };

			Some(era.since.div_euclid(YEAR_KEY_FACTOR) + (year - era.offset) * direction)
		}
		None => Some(year),
	}
}

fn is_valid(fields: &Fields) -> bool {
	in_range(fields.month, 1, MAX_MONTH as i32)
		&& in_range(fields.day, 1, MAX_DAY as i32)
		&& in_range(fields.day_of_year, 1, 366)
		&& in_range(fields.quarter, 1, 4)
		&& in_range(fields.hour24, 0, HOURS_PER_DAY as i32 - 1)
		&& in_range(fields.hour12, 1, HOURS_PER_HALF_DAY as i32)
		&& in_range(fields.hour_one_based, 1, HOURS_PER_DAY as i32)
		&& in_range(fields.minute, 0, 59)
		&& in_range(fields.second, 0, 59)
		&& in_range(fields.week, 1, 53)
		&& in_range(fields.iso_week, 1, 53)
		&& in_range(fields.weekday, 0, 6)
		&& in_range(fields.iso_weekday, 1, 7)
		&& in_range(fields.locale_weekday, 0, 6)
}

fn month_day(year: i32, day_of_year: i32) -> Option<(i32, i32)> {
	let mut left = day_of_year;

	for (index, days) in DAYS_IN_MONTH.iter().enumerate() {
		let length = *days as i32 + i32::from(index as u32 + 1 == FEBRUARY && is_leap_year(year));

		if (1..=length).contains(&left) {
			return Some((index as i32 + 1, left));
		}

		left -= length;
	}

	None
}

fn week_date(fields: &Fields, year: i32, locale: &Locale) -> Option<(i32, i32, i32)> {
	let (week, week_year, dow, doy) = match fields.iso_week {
		Some(week) => (week, fields.iso_week_year, ISO_WEEK_DOW, ISO_WEEK_DOY),
		None => (
			fields.week?,
			fields.week_year,
			locale.week_dow,
			locale.week_doy,
		),
	};
	let week_year = week_year.unwrap_or(year);
	let days = DAYS_PER_WEEK as i32;
	let weekday = fields
		.weekday
		.or(fields.iso_weekday.map(|day| day % days))
		.or(fields.locale_weekday.map(|day| (day + dow) % days))
		.unwrap_or(dow);
	let local_weekday = (days + weekday - dow).rem_euclid(days);
	let day_of_year =
		1 + days * (week - 1) + local_weekday + first_week_offset(week_year, dow, doy);

	let (resolved_year, resolved_day) = if day_of_year <= 0 {
		let previous = week_year - 1;

		(previous, days_in_year(previous) + day_of_year)
	} else if day_of_year > days_in_year(week_year) {
		(week_year + 1, day_of_year - days_in_year(week_year))
	} else {
		(week_year, day_of_year)
	};
	let (month, day) = month_day(resolved_year, resolved_day)?;

	Some((resolved_year, month, day))
}

fn date_of(fields: &Fields, year: i32, locale: &Locale) -> Option<(i32, i32, i32)> {
	if let Some(day_of_year) = fields.day_of_year {
		let (month, day) = month_day(year, day_of_year)?;

		return Some((year, month, day));
	}

	if fields.week.is_some() || fields.iso_week.is_some() {
		return week_date(fields, year, locale);
	}

	let month = fields
		.month
		.or(fields
			.quarter
			.map(|quarter| (quarter - 1) * MONTHS_PER_QUARTER as i32 + 1))
		.unwrap_or(1);

	Some((year, month, fields.day.unwrap_or(1)))
}

fn hour_of(fields: &Fields, locale: &Locale) -> Option<i32> {
	if let Some(hour) = fields.hour24 {
		return Some(hour);
	}

	if let Some(hour) = fields.hour_one_based {
		return Some(hour % HOURS_PER_DAY as i32);
	}

	let Some(hour12) = fields.hour12 else {
		return Some(0);
	};
	let half = HOURS_PER_HALF_DAY as i32;

	let Some(label) = fields.meridiem else {
		return Some(hour12 % half);
	};
	let wanted = label.to_lowercase();

	(0..HOURS_PER_DAY as usize)
		.find(|hour| {
			*hour as i32 % half == hour12 % half
				&& (locale.meridiem_lower[*hour].to_lowercase() == wanted
					|| locale.meridiem_upper[*hour].to_lowercase() == wanted)
		})
		.map(|hour| hour as i32)
}

pub(super) fn resolve(fields: Fields, locale: &Locale) -> Option<i64> {
	if let Some(millis) = fields.unix_millis {
		return Some(millis);
	}

	if !is_valid(&fields) {
		return None;
	}

	let year = fields.year.or(era_based_year(&fields)).unwrap_or(0);
	let (year, month, day) = date_of(&fields, year, locale)?;
	let hour = hour_of(&fields, locale)?;
	let minutes = i64::from(hour) * MINUTES_PER_HOUR_WIDE + i64::from(fields.minute.unwrap_or(0));
	let seconds = minutes * SECONDS_PER_MINUTE + i64::from(fields.second.unwrap_or(0));
	let time = seconds * MILLIS_PER_SECOND_WIDE + i64::from(fields.millisecond.unwrap_or(0));
	let date = i64::from(year) * i64::from(YEAR_KEY_FACTOR)
		+ i64::from(month) * i64::from(MONTH_KEY_FACTOR)
		+ i64::from(day);

	Some(date * MILLIS_PER_DAY + time)
}

impl Fields {
	pub(super) fn with(self, field: super::tokens::Field, value: i64) -> Self {
		use super::tokens::Field;

		let number = value as i32;

		match field {
			Field::Year => Self {
				year: Some(number),
				..self
			},
			Field::YearShort => Self {
				year: Some(short_year(number)),
				..self
			},
			Field::Month => Self {
				month: Some(number),
				..self
			},
			Field::Day => Self {
				day: Some(number),
				..self
			},
			Field::DayOfYear => Self {
				day_of_year: Some(number),
				..self
			},
			Field::Quarter => Self {
				quarter: Some(number),
				..self
			},
			Field::Hour24 => Self {
				hour24: Some(number),
				..self
			},
			Field::Hour12 => Self {
				hour12: Some(number),
				..self
			},
			Field::Hour1To24 => Self {
				hour_one_based: Some(number),
				..self
			},
			Field::Minute => Self {
				minute: Some(number),
				..self
			},
			Field::Second => Self {
				second: Some(number),
				..self
			},
			Field::Fraction(digits) => Self {
				millisecond: Some(fraction_millis(number, digits)),
				..self
			},
			Field::Week => Self {
				week: Some(number),
				..self
			},
			Field::IsoWeek => Self {
				iso_week: Some(number),
				..self
			},
			Field::WeekYear => Self {
				week_year: Some(number),
				..self
			},
			Field::WeekYearShort => Self {
				week_year: Some(short_year(number)),
				..self
			},
			Field::IsoWeekYear => Self {
				iso_week_year: Some(number),
				..self
			},
			Field::IsoWeekYearShort => Self {
				iso_week_year: Some(short_year(number)),
				..self
			},
			Field::Weekday => Self {
				weekday: Some(number),
				..self
			},
			Field::IsoWeekday => Self {
				iso_weekday: Some(number),
				..self
			},
			Field::LocaleWeekday => Self {
				locale_weekday: Some(number),
				..self
			},
			Field::EraYear => Self {
				era_year: Some(number),
				..self
			},
			Field::UnixSeconds => Self {
				unix_millis: Some(value * MILLIS_PER_SECOND_WIDE),
				..self
			},
			Field::UnixMillis => Self {
				unix_millis: Some(value),
				..self
			},
		}
	}
}

fn fraction_millis(value: i32, digits: usize) -> i32 {
	if digits <= super::constants::MILLISECOND_DIGITS {
		value * 10_i32.pow((super::constants::MILLISECOND_DIGITS - digits) as u32)
	} else {
		value / 10_i32.pow((digits - super::constants::MILLISECOND_DIGITS) as u32)
	}
}
