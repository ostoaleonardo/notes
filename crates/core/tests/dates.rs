use engine::dates::{
	DateNames, Moment, TitleFormatIssue, adjacent_title, check_title_format, format_date,
	parse_date, split_title_path,
};
use engine::templates::{TemplateContext, render_template};

fn ordinal(day: u32) -> String {
	let suffix = match (day % 10, day % 100) {
		(_, 11..=13) => "th",
		(1, _) => "st",
		(2, _) => "nd",
		(3, _) => "rd",
		_ => "th",
	};

	format!("{day}{suffix}")
}

fn names() -> DateNames {
	let list: Vec<String> = [
		"January",
		"February",
		"March",
		"April",
		"May",
		"June",
		"July",
		"August",
		"September",
		"October",
		"November",
		"December",
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec",
		"Sunday",
		"Monday",
		"Tuesday",
		"Wednesday",
		"Thursday",
		"Friday",
		"Saturday",
		"Sun",
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat",
		"am",
		"pm",
	]
	.iter()
	.map(|name| name.to_string())
	.chain((1..=31).map(ordinal))
	.collect();

	DateNames::from_list(&list).expect("names")
}

fn morning() -> Moment {
	Moment::from_parts(&[2026, 3, 5, 9, 7, 4, 4]).expect("moment")
}

fn afternoon() -> Moment {
	Moment::from_parts(&[2026, 12, 25, 15, 30, 45, 5]).expect("moment")
}

fn midnight() -> Moment {
	Moment::from_parts(&[2026, 1, 1, 0, 0, 0, 4]).expect("moment")
}

fn format(moment: &Moment, pattern: &str) -> String {
	format_date(moment, pattern, &names())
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
	fn passes_through_separators_and_unknown_letters() {
		assert_eq!(format(&morning(), "YYYY/MM/DD - x"), "2026/03/05 - x");
	}

	#[test]
	fn keeps_an_unclosed_bracket_literal() {
		assert_eq!(format(&morning(), "[YYYY"), "[2026");
	}

	#[test]
	fn rejects_invalid_parts_and_name_lists() {
		assert!(Moment::from_parts(&[2026, 13, 1, 0, 0, 0, 0]).is_none());
		assert!(Moment::from_parts(&[2026, 1, 1]).is_none());
		assert!(DateNames::from_list(&[]).is_none());
	}
}

mod template_variables {
	use super::*;

	fn render(content: &str, date_format: &str, time_format: &str) -> String {
		let names = names();
		let context = TemplateContext {
			title: "Plan",
			moment: afternoon(),
			names: &names,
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
		assert_eq!(check_title_format("YYYY-MM-DD"), None);
		assert_eq!(check_title_format("YYYY-MM"), None);
		assert_eq!(check_title_format("dddd [week]"), None);
	}

	#[test]
	fn treats_an_empty_format_as_the_default() {
		assert_eq!(check_title_format(""), None);
		assert_eq!(check_title_format("   "), None);
	}

	#[test]
	fn rejects_formats_without_any_date_token() {
		assert_eq!(
			check_title_format("abc"),
			Some(TitleFormatIssue::NoDateToken)
		);
		assert_eq!(
			check_title_format("HH:mm"),
			Some(TitleFormatIssue::InvalidChars)
		);
		assert_eq!(
			check_title_format("HH[h]mm"),
			Some(TitleFormatIssue::NoDateToken)
		);
	}

	#[test]
	fn rejects_characters_a_file_name_cannot_hold() {
		assert_eq!(
			check_title_format("YYYY-MM-DD [a|b]"),
			Some(TitleFormatIssue::InvalidChars)
		);
	}

	#[test]
	fn accepts_folders_separated_by_a_slash() {
		assert_eq!(check_title_format("YYYY/MM/DD"), None);
		assert_eq!(check_title_format("YYYY/MM/YYYY-MM-DD"), None);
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
				check_title_format(pattern),
				Some(TitleFormatIssue::InvalidPath),
				"{pattern}"
			);
		}
	}

	#[test]
	fn rejects_characters_that_break_links() {
		for pattern in ["YYYY #DD", "YYYY [^]DD", "YYYY/MM/DD ]"] {
			assert_eq!(
				check_title_format(pattern),
				Some(TitleFormatIssue::InvalidChars),
				"{pattern}"
			);
		}
	}

	#[test]
	fn rejects_names_a_file_system_would_change() {
		for pattern in ["YYYY/CON/DD", "YYYY/MM./DD", "YYYY/ MM/DD", "YYYY/MM /DD"] {
			assert_eq!(
				check_title_format(pattern),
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
		assert_eq!(parse_date("2026121", "YYYYMD", &names()), Some(20261201));
		assert_eq!(parse_date("20261212", "YYYYMD", &names()), Some(20261212));
		assert_eq!(parse_date("202615", "YYYYMD", &names()), Some(20260105));
		assert_eq!(parse_date("2026112", "YYYYMD", &names()), Some(20261102));
		assert_eq!(parse_date("2026", "YYYYMD", &names()), None);
	}

	#[test]
	fn writes_the_day_with_its_ordinal() {
		let names = names();

		for (day, expected) in [
			(1, "1st"),
			(2, "2nd"),
			(3, "3rd"),
			(11, "11th"),
			(22, "22nd"),
		] {
			let moment = Moment { day, ..afternoon() };

			assert_eq!(format_date(&moment, "Do", &names), expected);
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
				parse_date(text, "MMMM Do, YYYY", &names()),
				Some(20261212),
				"{text}"
			);
		}

		assert_eq!(
			parse_date("12.12.2026", "Do.MM.YYYY", &names()),
			Some(20261212)
		);
		assert_eq!(parse_date("12日", "Do", &names()), Some(112));
	}

	#[test]
	fn reads_an_ordinal_of_one_digit_before_text() {
		assert_eq!(
			parse_date("5th of May", "Do [of] MMMM", &names()),
			Some(505)
		);
		assert_eq!(parse_date("5 of May", "Do [of] MMMM", &names()), Some(505));
	}

	#[test]
	fn rejects_an_ordinal_that_is_not_a_day() {
		assert_eq!(parse_date("40th", "Do", &names()), None);
		assert_eq!(parse_date("th", "Do", &names()), None);
	}

	#[test]
	fn names_each_issue_for_the_bindings() {
		assert_eq!(TitleFormatIssue::NoDateToken.as_str(), "no_date_token");
		assert_eq!(TitleFormatIssue::InvalidChars.as_str(), "invalid_chars");
		assert_eq!(TitleFormatIssue::InvalidPath.as_str(), "invalid_path");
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
			parse_date("2026-12-05", "YYYY-MM-DD", &names()),
			Some(20261205)
		);
		assert_eq!(
			parse_date("05-12-2026", "DD-MM-YYYY", &names()),
			Some(20261205)
		);
		assert_eq!(parse_date("26.5.3", "YY.M.D", &names()), Some(20260503));
		assert_eq!(
			parse_date("2026 week 12-05", "YYYY [week] MM-DD", &names()),
			Some(20261205)
		);
	}

	#[test]
	fn rejects_titles_that_do_not_match_the_format() {
		assert_eq!(parse_date("2026-13-05", "YYYY-MM-DD", &names()), None);
		assert_eq!(parse_date("2026-12-05 extra", "YYYY-MM-DD", &names()), None);
		assert_eq!(parse_date("Meeting notes", "YYYY-MM-DD", &names()), None);
		assert_eq!(parse_date("2026-12", "YYYY-MM-DD", &names()), None);
	}

	#[test]
	fn reads_month_names_in_the_language() {
		assert_eq!(
			parse_date("December 2026", "MMMM YYYY", &names()),
			Some(20261201)
		);
		assert_eq!(
			parse_date("Dec 5, 2026", "MMM D, YYYY", &names()),
			Some(20261205)
		);
		assert_eq!(parse_date("Smarch 2026", "MMMM YYYY", &names()), None);
	}

	#[test]
	fn reads_weekday_names_without_using_them() {
		assert_eq!(
			parse_date("Saturday, 12 December", "dddd, D MMMM", &names()),
			Some(1212)
		);
		assert_eq!(
			parse_date("Someday, 12 December", "dddd, D MMMM", &names()),
			None
		);
		assert_eq!(parse_date("Sat", "ddd", &names()), Some(101));
	}

	#[test]
	fn prefers_the_longest_matching_name() {
		assert_eq!(
			parse_date("May 2026", "MMMM YYYY", &names()),
			Some(20260501)
		);
		assert_eq!(parse_date("Mar 2026", "MMM YYYY", &names()), Some(20260301));
	}

	#[test]
	fn navigates_titles_written_with_month_names() {
		let list = titles(&["November 2026", "December 2026", "January 2027"]);

		assert_eq!(
			adjacent_title(&list, "December 2026", "MMMM YYYY", true, &names()),
			Some("November 2026".to_string())
		);
		assert_eq!(
			adjacent_title(&list, "December 2026", "MMMM YYYY", false, &names()),
			Some("January 2027".to_string())
		);
	}

	#[test]
	fn does_not_navigate_formats_that_only_hold_a_weekday() {
		let list = titles(&["Saturday", "Sunday"]);

		assert_eq!(
			adjacent_title(&list, "Saturday", "dddd", false, &names()),
			None
		);
	}

	#[test]
	fn falls_back_to_the_default_format_when_it_is_invalid() {
		assert_eq!(parse_date("2026-12-05", "abc", &names()), Some(20261205));
		assert_eq!(parse_date("2026-12-05", "", &names()), Some(20261205));
	}

	#[test]
	fn reads_only_the_name_part_of_a_format_with_folders() {
		assert_eq!(parse_date("12", "YYYY/MM/DD", &names()), Some(112));
		assert_eq!(
			parse_date("2026-12-12", "YYYY/MM/YYYY-MM-DD", &names()),
			Some(20261212)
		);
		assert_eq!(parse_date("12", "YYYY/MM/[day ]DD", &names()), None);
		assert_eq!(
			parse_date("day 12", "YYYY/MM/[day ]DD", &names()),
			Some(112)
		);
	}

	#[test]
	fn navigates_inside_one_folder_level() {
		let list = titles(&["01", "11", "12", "Ideas"]);

		assert_eq!(
			adjacent_title(&list, "12", "YYYY/MM/DD", true, &names()),
			Some("11".to_string())
		);
		assert_eq!(
			adjacent_title(&list, "12", "YYYY/MM/DD", false, &names()),
			None
		);
	}

	#[test]
	fn finds_the_closest_earlier_and_later_note() {
		let list = titles(&["05-12-2026", "20-11-2026", "01-01-2027", "Ideas"]);

		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", true, &names()),
			Some("20-11-2026".to_string())
		);
		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", false, &names()),
			Some("01-01-2027".to_string())
		);
	}

	#[test]
	fn orders_by_date_and_not_by_text() {
		let list = titles(&["31-12-2025", "02-01-2026"]);

		assert_eq!(
			adjacent_title(&list, "02-01-2026", "DD-MM-YYYY", true, &names()),
			Some("31-12-2025".to_string())
		);
	}

	#[test]
	fn returns_nothing_without_a_neighbour_or_for_a_foreign_title() {
		let list = titles(&["05-12-2026"]);

		assert_eq!(
			adjacent_title(&list, "05-12-2026", "DD-MM-YYYY", false, &names()),
			None
		);
		assert_eq!(
			adjacent_title(&list, "Ideas", "DD-MM-YYYY", true, &names()),
			None
		);
	}
}
