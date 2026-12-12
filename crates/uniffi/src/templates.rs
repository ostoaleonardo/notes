use engine::dates::{DateNames, Moment};
use engine::templates::TemplateContext;

#[uniffi::export]
pub fn render_template(
	content: String,
	title: String,
	moment: Vec<i32>,
	names: Vec<String>,
	date_format: String,
	time_format: String,
) -> String {
	let (Some(moment), Some(names)) = (Moment::from_parts(&moment), DateNames::from_list(&names))
	else {
		return content;
	};

	engine::templates::render_template(
		&content,
		&TemplateContext {
			title: &title,
			moment,
			names: &names,
			date_format: &date_format,
			time_format: &time_format,
		},
	)
}

#[uniffi::export]
pub fn format_date(
	moment: Vec<i32>,
	names: Vec<String>,
	pattern: String,
	fallback: String,
) -> String {
	let (Some(moment), Some(names)) = (Moment::from_parts(&moment), DateNames::from_list(&names))
	else {
		return String::new();
	};

	let pattern = if pattern.trim().is_empty() {
		&fallback
	} else {
		&pattern
	};

	engine::dates::format_date(&moment, pattern, &names)
}

#[uniffi::export]
pub fn adjacent_daily_title(
	titles: Vec<String>,
	current: String,
	pattern: String,
	previous: bool,
	names: Vec<String>,
) -> String {
	let Some(names) = DateNames::from_list(&names) else {
		return String::new();
	};

	engine::dates::adjacent_title(&titles, &current, &pattern, previous, &names).unwrap_or_default()
}

#[uniffi::export]
pub fn split_title_path(formatted: String) -> Vec<String> {
	engine::dates::split_title_path(&formatted)
}

#[uniffi::export]
pub fn check_title_format(pattern: String) -> String {
	engine::dates::check_title_format(&pattern)
		.map_or_else(String::new, |issue| issue.as_str().to_string())
}
