use engine::dates::{
	Locale, Moment, TitleFormatIssue, adjacent_title, check_title_format, format_date, locale_for,
	parse_date, split_title_path,
};
use engine::templates::{TemplateContext, render_template};

const MILLIS_PER_DAY: i64 = 86_400_000;

fn day_key(date: i64) -> Option<i64> {
	Some(date * MILLIS_PER_DAY)
}

fn en() -> &'static Locale {
	locale_for("en")
}

fn morning() -> Moment {
	Moment::from_parts(&[2026, 3, 5, 9, 7, 4, 4, 0, 0]).expect("moment")
}

fn afternoon() -> Moment {
	Moment::from_parts(&[2026, 12, 25, 15, 30, 45, 5, 0, 0]).expect("moment")
}

fn midnight() -> Moment {
	Moment::from_parts(&[2026, 1, 1, 0, 0, 0, 4, 0, 0]).expect("moment")
}

fn format(moment: &Moment, pattern: &str) -> String {
	format_date(moment, pattern, en())
}

mod format_tokens {
	use super::*;

	#[test]
	fn pads_the_default_date_and_time() {
		assert_eq!(format(&morning(), "YYYY-MM-DD"), "2026-03-05");
		assert_eq!(format(&morning(), "HH:mm"), "09:07");
	}

	#[test]
	fn leaves_unpadded_values_for_single_letter_tokens() {
		assert_eq!(format(&morning(), "M/D/YY H:m:s"), "3/5/26 9:7:4");
	}

	#[test]
	fn uses_the_name_tables_for_months_and_weekdays() {
		assert_eq!(format(&afternoon(), "dddd, MMMM D"), "Friday, December 25");
		assert_eq!(format(&afternoon(), "ddd MMM"), "Fri Dec");
		assert_eq!(format(&afternoon(), "d"), "5");
	}

	#[test]
	fn converts_to_twelve_hours_with_a_meridiem() {
		assert_eq!(format(&afternoon(), "hh:mm A"), "03:30 PM");
		assert_eq!(format(&afternoon(), "h:mm a"), "3:30 pm");
		assert_eq!(format(&midnight(), "h A"), "12 AM");
	}

	#[test]
	fn keeps_bracketed_text_as_is() {
		assert_eq!(format(&morning(), "[Week of] YYYY"), "Week of 2026");
		assert_eq!(format(&morning(), "[YYYY] YYYY"), "YYYY 2026");
	}

	#[test]
	fn writes_nothing_for_the_zone_name_tokens() {
		assert_eq!(format(&morning(), "z"), "");
		assert_eq!(format(&morning(), "zz"), "");
		assert_eq!(format(&morning(), "YYYY-MM-DD[ ]z"), "2026-03-05 ");
		assert_eq!(
			split_title_path(&format(&morning(), "YYYY-MM-DD[ ]z")),
			["2026-03-05"]
		);
	}

	#[test]
	fn passes_through_separators_and_unknown_letters() {
		assert_eq!(format(&morning(), "YYYY/MM/DD - j"), "2026/03/05 - j");
	}

	#[test]
	fn keeps_an_unclosed_bracket_literal() {
		assert_eq!(format(&morning(), "[YYYY"), "[2026");
	}

	#[test]
	fn falls_back_to_english_for_an_unknown_language() {
		assert_eq!(locale_for("xx").code, "en");
		assert_eq!(locale_for("es-MX").code, "es");
		assert_eq!(locale_for("pt_BR").code, "pt");
		assert_eq!(locale_for("fr").code, "fr");
	}

	#[test]
	fn rejects_invalid_parts() {
		assert!(Moment::from_parts(&[2026, 13, 1, 0, 0, 0, 0, 0, 0]).is_none());
		assert!(Moment::from_parts(&[2026, 1, 1]).is_none());
	}
}

mod template_variables {
	use super::*;

	fn render(content: &str, date_format: &str, time_format: &str) -> String {
		let context = TemplateContext {
			title: "Plan",
			moment: afternoon(),
			locale: en(),
			date_format,
			time_format,
		};

		render_template(content, &context)
	}

	#[test]
	fn defaults_to_iso_date_and_twenty_four_hour_time() {
		assert_eq!(render("{{date}} {{time}}", "", ""), "2026-12-25 15:30");
	}

	#[test]
	fn uses_the_configured_default_formats() {
		assert_eq!(
			render("{{date}} {{time}}", "DD/MM/YYYY", "h:mm A"),
			"25/12/2026 3:30 PM"
		);
	}

	#[test]
	fn lets_a_format_override_the_configured_default() {
		assert_eq!(
			render("{{date:MMMM D}} {{time:HH}}", "DD/MM/YYYY", "h:mm A"),
			"December 25 15"
		);
	}

	#[test]
	fn tolerates_spaces_inside_the_braces() {
		assert_eq!(render("{{ date : YYYY }}", "", ""), "2026");
	}

	#[test]
	fn replaces_the_title_and_ignores_unknown_variables() {
		assert_eq!(
			render("# {{title}} {{other}} {{date:[{x}]}}", "", ""),
			"# Plan {{other}} {{date:[{x}]}}"
		);
	}
}

mod title_format {
	use super::*;

	#[test]
	fn accepts_formats_with_a_date_token() {
		assert_eq!(check_title_format("YYYY-MM-DD", en()), None);
		assert_eq!(check_title_format("YYYY-MM", en()), None);
		assert_eq!(check_title_format("dddd [week]", en()), None);
	}

	#[test]
	fn treats_an_empty_format_as_the_default() {
		assert_eq!(check_title_format("", en()), None);
		assert_eq!(check_title_format("   ", en()), None);
	}

	#[test]
	fn rejects_formats_without_any_date_token() {
		assert_eq!(
			check_title_format("abc", en()),
			Some(TitleFormatIssue::NoDateToken)
		);
		assert_eq!(
			check_title_format("HH:mm", en()),
			Some(TitleFormatIssue::InvalidChars)
		);
		assert_eq!(
			check_title_format("HH[h]mm", en()),
			Some(TitleFormatIssue::NoDateToken)
		);
	}

	#[test]
	fn rejects_characters_a_file_name_cannot_hold() {
		assert_eq!(
			check_title_format("YYYY-MM-DD [a|b]", en()),
			Some(TitleFormatIssue::InvalidChars)
		);
	}

	#[test]
	fn accepts_folders_separated_by_a_slash() {
		assert_eq!(check_title_format("YYYY/MM/DD", en()), None);
		assert_eq!(check_title_format("YYYY/MM/YYYY-MM-DD", en()), None);
	}

	#[test]
	fn rejects_empty_or_relative_folder_names() {
		for pattern in [
			"YYYY//DD",
			"/YYYY",
			"YYYY/",
			"YYYY/../DD",
			"YYYY/./DD",
			"YYYY/ /DD",
		] {
			assert_eq!(
				check_title_format(pattern, en()),
				Some(TitleFormatIssue::InvalidPath),
				"{pattern}"
			);
		}
	}

	#[test]
	fn rejects_characters_that_break_links() {
		for pattern in ["YYYY #DD", "YYYY [^]DD", "YYYY/MM/DD ]"] {
			assert_eq!(
				check_title_format(pattern, en()),
				Some(TitleFormatIssue::InvalidChars),
				"{pattern}"
			);
		}
	}

	#[test]
	fn rejects_names_a_file_system_would_change() {
		for pattern in ["YYYY/[CON]/DD", "YYYY/MM./DD", "YYYY/ MM/DD", "YYYY/MM /DD"] {
			assert_eq!(
				check_title_format(pattern, en()),
				Some(TitleFormatIssue::InvalidPath),
				"{pattern}"
			);
		}
	}

	#[test]
	fn splits_the_formatted_title_into_folders_and_name() {
		assert_eq!(split_title_path("2026/12/12"), ["2026", "12", "12"]);
		assert_eq!(split_title_path("2026-12-12"), ["2026-12-12"]);
	}

	#[test]
	fn cleans_each_part_of_the_path() {
		assert_eq!(split_title_path("a:b/ c. /d"), ["a b", "c", "d"]);
	}

	#[test]
	fn reads_variable_width_numbers_by_backtracking() {
		assert_eq!(parse_date("2026121", "YYYYMD", en()), day_key(20261201));
		assert_eq!(parse_date("20261212", "YYYYMD", en()), day_key(20261212));
		assert_eq!(parse_date("202615", "YYYYMD", en()), day_key(20260105));
		assert_eq!(parse_date("2026112", "YYYYMD", en()), day_key(20261102));
		assert_eq!(parse_date("2026", "YYYYMD", en()), None);
	}

	#[test]
	fn reads_a_title_without_consuming_text_for_the_zone_name_tokens() {
		assert_eq!(parse_date("20261201", "YYYYMMDDz", en()), day_key(20261201));
		assert_eq!(parse_date("2026-12-01", "YYYY-MM-DD zz", en()), None);
		assert_eq!(
			parse_date("2026-12-01 ", "YYYY-MM-DD zz", en()),
			day_key(20261201)
		);
	}

	#[test]
	fn writes_the_day_with_its_ordinal() {
		for (day, expected) in [
			(1, "1st"),
			(2, "2nd"),
			(3, "3rd"),
			(11, "11th"),
			(22, "22nd"),
		] {
			let moment = Moment { day, ..afternoon() };

			assert_eq!(format_date(&moment, "Do", en()), expected);
		}
	}

	#[test]
	fn reads_the_day_with_any_ordinal_suffix() {
		for text in [
			"December 12th, 2026",
			"December 12, 2026",
			"December 12º, 2026",
		] {
			assert_eq!(
				parse_date(text, "MMMM Do, YYYY", en()),
				day_key(20261212),
				"{text}"
			);
		}

		assert_eq!(
			parse_date("12.12.2026", "Do.MM.YYYY", en()),
			day_key(20261212)
		);
		assert_eq!(parse_date("12日", "Do", en()), day_key(112));
	}

	#[test]
	fn reads_an_ordinal_of_one_digit_before_text() {
		assert_eq!(parse_date("5th of May", "Do [of] MMMM", en()), day_key(505));
		assert_eq!(parse_date("5 of May", "Do [of] MMMM", en()), day_key(505));
	}

	#[test]
	fn rejects_an_ordinal_that_is_not_a_day() {
		assert_eq!(parse_date("40th", "Do", en()), None);
		assert_eq!(parse_date("th", "Do", en()), None);
	}

	#[test]
	fn names_each_issue_for_the_bindings() {
		assert_eq!(TitleFormatIssue::NoDateToken.as_str(), "no_date_token");
		assert_eq!(TitleFormatIssue::InvalidChars.as_str(), "invalid_chars");
		assert_eq!(TitleFormatIssue::InvalidPath.as_str(), "invalid_path");
	}
}

mod calendar_tokens {
	use super::*;

	fn written(moment: &Moment, pattern: &str) -> String {
		format_date(moment, pattern, en())
	}

	fn on(year: i32, month: u32, day: u32, hour: u32, weekday: u32) -> Moment {
		Moment {
			year,
			month,
			day,
			hour,
			minute: 0,
			second: 0,
			weekday,
			millisecond: 0,
			offset: 0,
		}
	}

	#[test]
	fn counts_the_day_of_the_year_with_leap_years() {
		assert_eq!(written(&on(2024, 12, 31, 0, 2), "DDD"), "366");
		assert_eq!(written(&on(2023, 12, 31, 0, 0), "DDD"), "365");
		assert_eq!(written(&on(2024, 3, 1, 0, 5), "DDDD"), "061");
		assert_eq!(written(&on(2023, 3, 1, 0, 3), "DDDD"), "060");
		assert_eq!(written(&on(1900, 3, 1, 0, 4), "DDD"), "60");
		assert_eq!(written(&on(2000, 3, 1, 0, 3), "DDD"), "61");
		assert_eq!(written(&on(2024, 1, 1, 0, 1), "DDDo"), "1st");
	}

	#[test]
	fn names_the_quarter_and_its_ordinal() {
		assert_eq!(written(&on(2026, 1, 1, 0, 4), "Q Qo"), "1 1st");
		assert_eq!(written(&on(2026, 12, 1, 0, 2), "Q Qo"), "4 4th");
	}

	#[test]
	fn writes_the_iso_weekday_with_sunday_last() {
		assert_eq!(written(&on(2026, 12, 13, 0, 0), "E d"), "7 0");
		assert_eq!(written(&on(2026, 12, 14, 0, 1), "E d"), "1 1");
	}

	#[test]
	fn writes_hours_from_one_to_twenty_four() {
		assert_eq!(written(&on(2026, 1, 1, 0, 4), "k kk"), "24 24");
		assert_eq!(written(&on(2026, 1, 1, 5, 4), "k kk"), "5 05");
	}

	#[test]
	fn writes_the_short_weekday_and_the_ordinals_of_month_and_weekday() {
		assert_eq!(written(&on(2026, 2, 3, 0, 2), "dd do Mo"), "Tu 2nd 2nd");
	}

	#[test]
	fn treats_calendar_tokens_as_date_tokens() {
		assert_eq!(check_title_format("[Q]Q", en()), None);
		assert_eq!(check_title_format("DDDD", en()), None);
		assert_eq!(
			check_title_format("kk", en()),
			Some(TitleFormatIssue::NoDateToken)
		);
	}
}

mod reader_tokens {
	use super::*;

	fn read(text: &str, pattern: &str) -> Option<i64> {
		parse_date(text, pattern, en())
	}

	#[test]
	fn reads_the_day_of_the_year_with_leap_years() {
		assert_eq!(read("2026-346", "YYYY-DDD"), day_key(20261212));
		assert_eq!(read("2024-060", "YYYY-DDDD"), day_key(20240229));
		assert_eq!(read("2023-060", "YYYY-DDDD"), day_key(20230301));
		assert_eq!(read("2026-367", "YYYY-DDD"), None);
	}

	#[test]
	fn reads_the_quarter_and_the_ordinals_of_month_and_year_day() {
		assert_eq!(read("2026 Q4", "YYYY [Q]Q"), day_key(20261001));
		assert_eq!(
			read("2026 3rd quarter", "YYYY Qo [quarter]"),
			day_key(20260701)
		);
		assert_eq!(read("12th 2026", "Mo YYYY"), day_key(20261201));
		assert_eq!(
			read("2026 on the 100th", "YYYY [on the] DDDo"),
			day_key(20260410)
		);
	}

	#[test]
	fn reads_the_week_into_a_date() {
		assert_eq!(read("2020-W53-7", "GGGG-[W]WW-E"), day_key(20210103));
		assert_eq!(read("2025-W01-1", "GGGG-[W]WW-E"), day_key(20241230));
		assert_eq!(read("2026-W50", "GGGG-[W]WW"), day_key(20261207));
		assert_eq!(read("2021 2 0", "gggg w e"), day_key(20210103));
	}

	#[test]
	fn reads_japanese_eras_and_their_years() {
		let ja = locale_for("ja");

		assert_eq!(parse_date("令和8年", "NNNNyo", ja), day_key(20260101));
		assert_eq!(parse_date("平成31年", "NNNNyo", ja), day_key(20190101));
		assert_eq!(
			parse_date("昭和64年 3月 4日", "NNNNyo M月 D日", ja),
			day_key(19890304)
		);
		assert_eq!(parse_date("2026 AD", "YYYY N", en()), day_key(20260101));
	}

	#[test]
	fn reads_years_before_the_common_era_backwards() {
		assert_eq!(read("Before Christ 6", "NNNN y"), day_key(-49899));
		assert_eq!(read("Before Christ 1", "NNNN y"), day_key(101));
	}

	#[test]
	fn reads_unix_time_as_the_order_key() {
		assert_eq!(read("1797123990", "X"), Some(1_797_123_990_000));
		assert_eq!(read("1797123990262", "x"), Some(1_797_123_990_262));
		assert_eq!(read("-1", "X"), Some(-1000));
	}

	#[test]
	fn orders_titles_by_their_time_of_day() {
		let titles = [
			"2026-12-12 09-30".to_string(),
			"2026-12-12 18-05".to_string(),
			"2026-12-13 00-10".to_string(),
		];

		assert_eq!(
			adjacent_title(&titles, "2026-12-12 09-30", "YYYY-MM-DD HH-mm", false, en()),
			Some("2026-12-12 18-05".to_string())
		);
		assert_eq!(
			adjacent_title(&titles, "2026-12-13 00-10", "YYYY-MM-DD HH-mm", true, en()),
			Some("2026-12-12 18-05".to_string())
		);
	}

	#[test]
	fn reads_twelve_hour_times_with_the_meridiem_of_the_language() {
		let evening = read("2026-12-12 6 PM", "YYYY-MM-DD h A").unwrap();
		let noon = read("2026-12-12 12 pm", "YYYY-MM-DD h a").unwrap();
		let midnight = read("2026-12-12 12 AM", "YYYY-MM-DD h A").unwrap();
		let base = day_key(20261212).unwrap();

		assert_eq!(evening - base, 18 * 3_600_000);
		assert_eq!(noon - base, 12 * 3_600_000);
		assert_eq!(midnight - base, 0);
		assert_eq!(
			parse_date("2026-12-12 7 вечера", "YYYY-MM-DD h A", locale_for("ru")).unwrap() - base,
			19 * 3_600_000
		);
	}

	#[test]
	fn reads_hours_from_one_to_twenty_four_and_fractions() {
		let base = day_key(20261212).unwrap();

		assert_eq!(read("2026-12-12 24", "YYYY-MM-DD k").unwrap() - base, 0);
		assert_eq!(
			read("2026-12-12 05", "YYYY-MM-DD kk").unwrap() - base,
			5 * 3_600_000
		);
		assert_eq!(
			read("2026-12-12 1.5", "YYYY-MM-DD s.S").unwrap() - base,
			1_500
		);
		assert_eq!(
			read("2026-12-12 7.123456", "YYYY-MM-DD s.SSSSSS").unwrap() - base,
			7_123
		);
	}

	#[test]
	fn ignores_the_offset_when_ordering() {
		assert_eq!(read("2026-12-12 -0600", "YYYY-MM-DD ZZ"), day_key(20261212));
		assert_eq!(read("2026-12-12 +05:30", "YYYY-MM-DD Z"), day_key(20261212));
	}

	#[test]
	fn reads_years_in_every_width() {
		assert_eq!(read("2026", "Y"), day_key(20260101));
		assert_eq!(read("02026", "YYYYY"), day_key(20260101));
		assert_eq!(read("+002026", "YYYYYY"), day_key(20260101));
		assert_eq!(read("99", "YY"), day_key(19990101));
		assert_eq!(read("68", "YY"), day_key(20680101));
		assert_eq!(read("69", "YY"), day_key(19690101));
	}

	#[test]
	fn rejects_impossible_values() {
		assert_eq!(read("2026 25", "YYYY H"), None);
		assert_eq!(read("2026 13", "YYYY M"), None);
		assert_eq!(read("2026 W54", "GGGG-[W]W"), None);
	}
}

mod long_formats {
	use super::*;

	fn written(language: &str, pattern: &str) -> String {
		format_date(&afternoon(), pattern, locale_for(language))
	}

	#[test]
	fn expands_each_long_format_with_the_language() {
		assert_eq!(written("en", "L"), "12/25/2026");
		assert_eq!(written("en", "LL"), "December 25, 2026");
		assert_eq!(written("es", "LL"), "25 de diciembre de 2026");
		assert_eq!(written("de", "L"), "25.12.2026");
		assert_eq!(written("en", "LT"), "3:30 PM");
		assert_eq!(written("fr", "LTS"), "15:30:45");
	}

	#[test]
	fn derives_the_short_forms_from_the_long_ones() {
		assert_eq!(written("en", "l"), "12/25/2026");
		assert_eq!(written("en", "ll"), "Dec 25, 2026");
		assert_eq!(written("en", "llll"), "Fri, Dec 25, 2026 3:30 PM");
	}

	#[test]
	fn keeps_escaped_text_and_mixes_with_other_tokens() {
		assert_eq!(written("en", "[LL] L"), "LL 12/25/2026");
		assert_eq!(written("en", "L [-] LT"), "12/25/2026 - 3:30 PM");
	}

	#[test]
	fn validates_the_expanded_format() {
		assert_eq!(check_title_format("LL", en()), None);
		assert_eq!(
			check_title_format("LT", en()),
			Some(TitleFormatIssue::InvalidChars)
		);
		assert_eq!(
			check_title_format("LLL", en()),
			Some(TitleFormatIssue::InvalidChars)
		);
		assert_eq!(check_title_format("L", en()), None);
	}

	#[test]
	fn splits_a_slash_long_format_into_folders() {
		let title = written("en", "L");

		assert_eq!(split_title_path(&title), ["12", "25", "2026"]);
	}

	#[test]
	fn reads_titles_written_with_a_long_format() {
		let es = locale_for("es");

		assert_eq!(
			parse_date("25 de diciembre de 2026", "LL", es),
			day_key(20261225)
		);
		assert_eq!(
			parse_date("3 de enero de 2027", "LL", es),
			day_key(20270103)
		);
	}
}

mod week_tokens {
	use super::*;

	fn on(year: i32, month: u32, day: u32, weekday: u32) -> Moment {
		Moment::from_parts(&[
			year,
			month as i32,
			day as i32,
			12,
			0,
			0,
			weekday as i32,
			0,
			0,
		])
		.expect("moment")
	}

	fn written(language: &str, moment: &Moment, pattern: &str) -> String {
		format_date(moment, pattern, locale_for(language))
	}

	#[test]
	fn numbers_iso_weeks_across_the_year_boundary() {
		assert_eq!(
			written("en", &on(2021, 1, 3, 0), "GGGG-[W]WW-E"),
			"2020-W53-7"
		);
		assert_eq!(
			written("en", &on(2024, 12, 30, 1), "GGGG-[W]WW-E"),
			"2025-W01-1"
		);
		assert_eq!(
			written("en", &on(2026, 1, 1, 4), "GGGG-WW GG"),
			"2026-01 26"
		);
	}

	#[test]
	fn follows_the_first_day_of_the_week_of_each_language() {
		let sunday = on(2021, 1, 3, 0);

		assert_eq!(written("en", &sunday, "gggg w e"), "2021 2 0");
		assert_eq!(written("es", &sunday, "gggg w e"), "2020 53 6");
		assert_eq!(written("ar", &sunday, "gggg w e"), "٢٠٢١ ٢ ١");
	}

	#[test]
	fn writes_the_week_ordinals_of_the_language() {
		let day = on(2026, 12, 12, 6);

		assert_eq!(written("en", &day, "Wo wo"), "50th 50th");
		assert_eq!(written("fr", &day, "Wo"), "50e");
	}

	#[test]
	fn pads_week_years_to_their_width() {
		let day = on(2026, 12, 12, 6);

		assert_eq!(written("en", &day, "GGGGG ggggg gg"), "02026 02026 26");
	}
}

mod time_zone_tokens {
	use super::*;

	fn at(parts: [i32; 9], pattern: &str) -> String {
		let moment = Moment::from_parts(&parts).expect("moment");

		format_date(&moment, pattern, en())
	}

	#[test]
	fn writes_the_offset_with_and_without_a_colon() {
		let utc = [2026, 12, 12, 18, 0, 0, 6, 0, 0];
		let mexico = [2026, 12, 12, 18, 0, 0, 6, 0, -360];
		let india = [2026, 12, 12, 18, 0, 0, 6, 0, 330];

		assert_eq!(at(utc, "Z ZZ"), "+00:00 +0000");
		assert_eq!(at(mexico, "Z ZZ"), "-06:00 -0600");
		assert_eq!(at(india, "Z ZZ"), "+05:30 +0530");
	}

	#[test]
	fn writes_the_instant_as_unix_time() {
		let utc = [1970, 1, 1, 0, 0, 1, 4, 250, 0];
		let mexico = [2026, 12, 12, 12, 0, 0, 6, 5, -360];

		assert_eq!(at(utc, "X x"), "1 1250");
		assert_eq!(at(mexico, "X x"), "1797098400 1797098400005");
	}

	#[test]
	fn floors_unix_seconds_before_the_epoch() {
		let before = [1969, 12, 31, 23, 59, 59, 3, 500, 0];

		assert_eq!(at(before, "X x"), "-1 -500");
	}

	#[test]
	fn writes_fractions_of_a_second() {
		let value = [2026, 1, 1, 0, 0, 0, 4, 45, 0];

		assert_eq!(at(value, "S SS SSS"), "0 04 045");
		assert_eq!(at(value, "SSSS SSSSSSSSS"), "0450 045000000");
	}

	#[test]
	fn rejects_a_moment_with_an_impossible_offset_or_millisecond() {
		assert!(Moment::from_parts(&[2026, 1, 1, 0, 0, 0, 4, 1000, 0]).is_none());
		assert!(Moment::from_parts(&[2026, 1, 1, 0, 0, 0, 4, 0, 1441]).is_none());
		assert!(Moment::from_parts(&[2026, 1, 1, 0, 0, 0, 4]).is_none());
	}
}

mod eras {
	use super::*;

	fn written(language: &str, moment: &Moment, pattern: &str) -> String {
		format_date(moment, pattern, locale_for(language))
	}

	fn on(year: i32, month: u32, day: u32) -> Moment {
		Moment {
			year,
			month,
			day,
			hour: 12,
			minute: 0,
			second: 0,
			weekday: 0,
			millisecond: 0,
			offset: 0,
		}
	}

	#[test]
	fn writes_the_common_era_in_every_size() {
		assert_eq!(
			written("en", &on(2026, 12, 12), "N NN NNN NNNN NNNNN"),
			"AD AD AD Anno Domini AD"
		);
		assert_eq!(
			written("es", &on(2026, 12, 12), "y yy yyy yyyy yo"),
			"2026 2026 2026 2026 2026º"
		);
	}

	#[test]
	fn counts_years_before_the_common_era_backwards() {
		assert_eq!(
			written("en", &on(-5, 1, 1), "NNNN y yo"),
			"Before Christ 6 6th"
		);
	}

	#[test]
	fn writes_japanese_eras_with_their_boundaries() {
		assert_eq!(written("ja", &on(2019, 5, 1), "N y yy"), "R 1 01");
		assert_eq!(written("ja", &on(2019, 4, 30), "NNNN y"), "平成 31");
		assert_eq!(written("ja", &on(1989, 1, 8), "NNNNN y"), "㍻ 1");
		assert_eq!(written("ja", &on(1989, 1, 7), "NNNN y"), "昭和 64");
		assert_eq!(written("ja", &on(2026, 12, 12), "NNNN yo"), "令和 8年");
	}

	#[test]
	fn writes_the_first_japanese_year_with_the_special_word() {
		assert_eq!(written("ja", &on(2019, 5, 1), "yo"), "元年");
	}

	#[test]
	fn treats_era_letters_as_tokens_so_they_must_be_escaped() {
		assert_eq!(written("en", &on(2026, 1, 1), "[Note] YYYY"), "Note 2026");
		assert_eq!(
			check_title_format("[CON]", en()),
			Some(TitleFormatIssue::InvalidPath)
		);
	}
}

mod locale_data {
	use super::*;

	fn written(language: &str, pattern: &str) -> String {
		format_date(&afternoon(), pattern, locale_for(language))
	}

	#[test]
	fn uses_the_genitive_month_after_a_day() {
		assert_eq!(written("ru", "D MMMM YYYY"), "25 декабря 2026");
		assert_eq!(written("ru", "MMMM YYYY"), "декабрь 2026");
		assert_eq!(written("ru", "Do [de] MMMM"), "25-го de декабря");
		assert_eq!(written("ru", "D-MMMM"), "25-декабрь");
		assert_eq!(written("uk", "D MMMM"), "25 грудня");
	}

	#[test]
	fn needs_a_dot_in_the_czech_rule_to_be_optional() {
		assert_eq!(written("cs", "D. MMMM"), "25. prosince");
		assert_eq!(written("cs", "D MMMM"), "25 prosince");
		assert_eq!(written("cs", "MMMM"), "prosinec");
	}

	#[test]
	fn writes_the_ordinal_of_each_language() {
		assert_eq!(written("fr", "Do"), "25");
		assert_eq!(written("tr", "Do"), "25");
		assert_eq!(written("es", "Do"), "25º");
		assert_eq!(written("sv", "Do"), "25:e");
		assert_eq!(written("nl", "Do"), "25ste");
		assert_eq!(written("ja", "Do"), "25日");
		assert_eq!(written("de", "Do"), "25.");
	}

	#[test]
	fn writes_the_first_french_day_with_er() {
		let first = Moment {
			day: 1,
			..afternoon()
		};

		assert_eq!(format_date(&first, "Do", locale_for("fr")), "1er");
	}

	#[test]
	fn picks_the_period_of_the_day_by_hour() {
		let evening = Moment {
			hour: 19,
			..afternoon()
		};

		assert_eq!(written("ru", "A"), "дня");
		assert_eq!(format_date(&evening, "A", locale_for("ru")), "вечера");
		assert_eq!(format_date(&morning(), "A", locale_for("ru")), "утра");
		assert_eq!(written("en", "A a"), "PM pm");
		assert_eq!(format_date(&morning(), "A a", locale_for("en")), "AM am");
	}

	#[test]
	fn writes_arabic_indic_digits_everywhere() {
		assert_eq!(written("ar", "YYYY-MM-DD"), "٢٠٢٦-١٢-٢٥");
		assert_eq!(written("ar", "D [de] MMMM"), "٢٥ de ديسمبر");
	}

	#[test]
	fn reads_arabic_indic_digits_back() {
		assert_eq!(
			parse_date("٢٠٢٦-١٢-٢٥", "YYYY-MM-DD", locale_for("ar")),
			day_key(20261225)
		);
	}

	#[test]
	fn writes_and_reads_the_arabic_comma() {
		let ar = locale_for("ar");

		assert_eq!(written("ar", "dddd, D"), "الجمعة، ٢٥");
		assert_eq!(parse_date("الجمعة، ٢٥", "dddd, D", ar), day_key(125));
	}

	#[test]
	fn reads_both_forms_of_a_month() {
		let ru = locale_for("ru");

		assert_eq!(
			parse_date("25 декабря 2026", "D MMMM YYYY", ru),
			day_key(20261225)
		);
		assert_eq!(
			parse_date("декабрь 2026", "MMMM YYYY", ru),
			day_key(20261201)
		);
	}

	#[test]
	fn keeps_the_dots_of_abbreviated_names() {
		assert_eq!(written("es", "MMM"), "dic.");
		assert_eq!(written("de", "ddd"), "Fr.");
	}
}

mod daily_navigation {
	use super::*;

	fn titles(list: &[&str]) -> Vec<String> {
		list.iter().map(|title| title.to_string()).collect()
	}

	#[test]
	fn reads_a_title_written_with_the_format() {
		assert_eq!(
			parse_date("2026-12-05", "YYYY-MM-DD", en()),
			day_key(20261205)
		);
		assert_eq!(
			parse_date("05-12-2026", "DD-MM-YYYY", en()),
			day_key(20261205)
		);
		assert_eq!(parse_date("26.5.3", "YY.M.D", en()), day_key(20260503));
		assert_eq!(
			parse_date("2026 week 12-05", "YYYY [week] MM-DD", en()),
			day_key(20261205)
		);
	}

	#[test]
	fn rejects_titles_that_do_not_match_the_format() {
		assert_eq!(parse_date("2026-13-05", "YYYY-MM-DD", en()), None);
		assert_eq!(parse_date("2026-12-05 extra", "YYYY-MM-DD", en()), None);
		assert_eq!(parse_date("Meeting notes", "YYYY-MM-DD", en()), None);
		assert_eq!(parse_date("2026-12", "YYYY-MM-DD", en()), None);
	}

	#[test]
	fn reads_month_names_in_the_language() {
		assert_eq!(
			parse_date("December 2026", "MMMM YYYY", en()),
			day_key(20261201)
		);
		assert_eq!(
			parse_date("Dec 5, 2026", "MMM D, YYYY", en()),
			day_key(20261205)
		);
		assert_eq!(parse_date("Smarch 2026", "MMMM YYYY", en()), None);
	}

	#[test]
	fn reads_weekday_names_without_using_them() {
		assert_eq!(
			parse_date("Saturday, 12 December", "dddd, D MMMM", en()),
			day_key(1212)
		);
		assert_eq!(
			parse_date("Someday, 12 December", "dddd, D MMMM", en()),
			None
		);
		assert_eq!(parse_date("Sat", "ddd", en()), day_key(101));
	}

	#[test]
	fn prefers_the_longest_matching_name() {
		assert_eq!(parse_date("May 2026", "MMMM YYYY", en()), day_key(20260501));
		assert_eq!(parse_date("Mar 2026", "MMM YYYY", en()), day_key(20260301));
	}

	#[test]
	fn navigates_titles_written_with_month_names() {
		let list = titles(&["November 2026", "December 2026", "January 2027"]);

		assert_eq!(
			adjacent_title(&list, "December 2026", "MMMM YYYY", true, en()),
			Some("November 2026".to_string())
		);
		assert_eq!(
			adjacent_title(&list, "December 2026", "MMMM YYYY", false, en()),
			Some("January 2027".to_string())
		);
	}

	#[test]
	fn does_not_navigate_formats_that_only_hold_a_weekday() {
		let list = titles(&["Saturday", "Sunday"]);

		assert_eq!(adjacent_title(&list, "Saturday", "dddd", false, en()), None);
	}

	#[test]
	fn falls_back_to_the_default_format_when_it_is_invalid() {
		assert_eq!(parse_date("2026-12-05", "abc", en()), day_key(20261205));
		assert_eq!(parse_date("2026-12-05", "", en()), day_key(20261205));
	}

	#[test]
	fn reads_only_the_name_part_of_a_format_with_folders() {
		assert_eq!(parse_date("12", "YYYY/MM/DD", en()), day_key(112));
		assert_eq!(
			parse_date("2026-12-12", "YYYY/MM/YYYY-MM-DD", en()),
			day_key(20261212)
		);
		assert_eq!(parse_date("12", "YYYY/MM/[day ]DD", en()), None);
		assert_eq!(parse_date("day 12", "YYYY/MM/[day ]DD", en()), day_key(112));
	}

	#[test]
	fn navigates_inside_one_folder_level() {
		let list = titles(&["01", "11", "12", "Ideas"]);

		assert_eq!(
			adjacent_title(&list, "12", "YYYY/MM/DD", true, en()),
			Some("11".to_string())
		);
		assert_eq!(adjacent_title(&list, "12", "YYYY/MM/DD", false, en()), None);
	}

	#[test]
	fn finds_the_closest_earlier_and_later_note() {
		let list = titles(&["05-12-2026", "20-11-2026", "01-01-2027", "Ideas"]);

		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", true, en()),
			Some("20-11-2026".to_string())
		);
		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", false, en()),
			Some("01-01-2027".to_string())
		);
	}

	#[test]
	fn orders_by_date_and_not_by_text() {
		let list = titles(&["31-12-2025", "02-01-2026"]);

		assert_eq!(
			adjacent_title(&list, "02-01-2026", "DD-MM-YYYY", true, en()),
			Some("31-12-2025".to_string())
		);
	}

	#[test]
	fn returns_nothing_without_a_neighbour_or_for_a_foreign_title() {
		let list = titles(&["05-12-2026"]);

		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", false, en()),
			None
		);
		assert_eq!(
			adjacent_title(&list, "Ideas", "DD-MM-YYYY", true, en()),
			None
		);
	}
}

mod moment_oracle {
	use super::*;
	use serde_json::Value;

	const ORACLE: &str = include_str!("fixtures/moment-oracle.json");

	#[test]
	fn writes_what_moment_writes() {
		let oracle: Value = serde_json::from_str(ORACLE).unwrap();
		let moments: Vec<Moment> = oracle["moments"]
			.as_array()
			.unwrap()
			.iter()
			.map(|parts| {
				let parts: Vec<i32> = parts
					.as_array()
					.unwrap()
					.iter()
					.map(|part| part.as_i64().unwrap() as i32)
					.collect();

				Moment::from_parts(&parts).unwrap()
			})
			.collect();
		let mut differences = Vec::new();

		for case in oracle["cases"].as_array().unwrap() {
			let language = case["language"].as_str().unwrap();
			let pattern = case["pattern"].as_str().unwrap();
			let expected = case["expected"].as_array().unwrap();

			for (moment, want) in moments.iter().zip(expected) {
				let got = format_date(moment, pattern, locale_for(language));

				if got != want.as_str().unwrap() {
					differences.push(format!(
						"{language} {pattern:?} {}-{}-{}: got {got:?}, moment {want}",
						moment.year, moment.month, moment.day
					));
				}
			}
		}

		assert!(
			differences.is_empty(),
			"{} differences, first ones:\n{}",
			differences.len(),
			differences
				.iter()
				.take(25)
				.cloned()
				.collect::<Vec<_>>()
				.join("\n")
		);
	}

	const ROUND_TRIP: [&str; 8] = [
		"D MMMM YYYY",
		"dddd, D MMMM YYYY",
		"D MMMM YYYY h.mm A",
		"YYYY-MM-DD HH-mm-ss.SSS ZZ",
		"LL",
		"ll",
		"GGGG-[W]WW-E",
		"gggg-[W]ww-e",
	];
	const WITH_MINUTES: &str = "D MMMM YYYY h.mm A";
	const WITH_FRACTION: &str = "YYYY-MM-DD HH-mm-ss.SSS ZZ";

	#[test]
	fn reads_back_what_moment_writes() {
		let oracle: Value = serde_json::from_str(ORACLE).unwrap();
		let moments: Vec<Vec<i64>> = oracle["moments"]
			.as_array()
			.unwrap()
			.iter()
			.map(|parts| {
				parts
					.as_array()
					.unwrap()
					.iter()
					.map(|part| part.as_i64().unwrap())
					.collect()
			})
			.collect();
		let mut differences = Vec::new();

		for case in oracle["cases"].as_array().unwrap() {
			let pattern = case["pattern"].as_str().unwrap();

			let language = case["language"].as_str().unwrap();
			let locale = locale_for(language);

			if !ROUND_TRIP.contains(&pattern) || check_title_format(pattern, locale).is_some() {
				continue;
			}
			let expected = case["expected"].as_array().unwrap();

			for (parts, text) in moments.iter().zip(expected) {
				let text = text.as_str().unwrap();
				let date = parts[0] * 10_000 + parts[1] * 100 + parts[2];
				let time = if pattern == WITH_FRACTION {
					((parts[3] * 60 + parts[4]) * 60 + parts[5]) * 1000 + parts[7]
				} else if pattern == WITH_MINUTES {
					(parts[3] * 60 + parts[4]) * 60_000
				} else {
					0
				};
				let want = date * MILLIS_PER_DAY + time;

				match parse_date(text, pattern, locale) {
					Some(got) if got == want => {}
					other => differences.push(format!(
						"{language} {pattern:?} {text:?}: got {other:?}, want {want}"
					)),
				}
			}
		}

		assert!(
			differences.is_empty(),
			"{} differences, first ones:\n{}",
			differences.len(),
			differences
				.iter()
				.take(25)
				.cloned()
				.collect::<Vec<_>>()
				.join("\n")
		);
	}
}
