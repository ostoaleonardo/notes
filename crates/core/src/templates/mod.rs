mod constants;

use crate::dates::{DEFAULT_DATE_FORMAT, DEFAULT_TIME_FORMAT, DateNames, Moment, format_date};
use crate::syntax::patterns::TEMPLATE_VARIABLE;
use constants::{DATE_KEY, FORMAT_GROUP, KEY_GROUP, TIME_KEY, TITLE_KEY};

pub struct TemplateContext<'a> {
	pub title: &'a str,
	pub moment: Moment,
	pub names: &'a DateNames,
	pub date_format: &'a str,
	pub time_format: &'a str,
}

fn or_default<'a>(value: &'a str, fallback: &'a str) -> &'a str {
	if value.trim().is_empty() {
		fallback
	} else {
		value
	}
}

pub fn render_template(content: &str, context: &TemplateContext) -> String {
	TEMPLATE_VARIABLE
		.replace_all(content, |captures: &regex::Captures| {
			let key = &captures[KEY_GROUP];
			let format = captures.get(FORMAT_GROUP).map(|found| found.as_str());

			match key {
				DATE_KEY => format_date(
					&context.moment,
					format.unwrap_or(or_default(context.date_format, DEFAULT_DATE_FORMAT)),
					context.names,
				),
				TIME_KEY => format_date(
					&context.moment,
					format.unwrap_or(or_default(context.time_format, DEFAULT_TIME_FORMAT)),
					context.names,
				),
				TITLE_KEY => context.title.to_string(),
				_ => captures[0].to_string(),
			}
		})
		.into_owned()
}
