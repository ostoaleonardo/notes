use crate::records::{EngineError, TemplateReport, TemplateSaveRequest};
use crate::repository::{ForeignRepository, RepositoryFiles, StateHandle, VersionsHandle};
use crate::source::{ForeignSink, NoteSink};
use engine::dates::{Moment, locale_for};
use engine::templates::TemplateContext;
use std::sync::Arc;

#[uniffi::export]
pub fn render_template(
	content: String,
	title: String,
	moment: Vec<i32>,
	language: String,
	date_format: String,
	time_format: String,
) -> String {
	let Some(moment) = Moment::from_parts(&moment) else {
		return content;
	};

	engine::templates::render_template(
		&content,
		&TemplateContext {
			title: &title,
			moment,
			locale: locale_for(&language),
			date_format: &date_format,
			time_format: &time_format,
		},
	)
}

#[uniffi::export]
pub fn format_date(
	moment: Vec<i32>,
	language: String,
	pattern: String,
	fallback: String,
) -> String {
	let Some(moment) = Moment::from_parts(&moment) else {
		return String::new();
	};

	let pattern = if pattern.trim().is_empty() {
		&fallback
	} else {
		&pattern
	};

	engine::dates::format_date(&moment, pattern, locale_for(&language))
}

#[uniffi::export]
pub fn adjacent_daily_title(
	titles: Vec<String>,
	current: String,
	pattern: String,
	previous: bool,
	language: String,
) -> String {
	engine::dates::adjacent_title(&titles, &current, &pattern, previous, locale_for(&language))
		.unwrap_or_default()
}

#[uniffi::export]
pub fn split_title_path(formatted: String) -> Vec<String> {
	engine::dates::split_title_path(&formatted)
}

#[uniffi::export]
pub fn check_title_format(pattern: String, language: String) -> String {
	engine::dates::check_title_format(&pattern, locale_for(&language))
		.map_or_else(String::new, |issue| issue.as_str().to_string())
}

#[uniffi::export]
pub fn save_template(
	repository: Arc<dyn RepositoryFiles>,
	versions: Arc<VersionsHandle>,
	state: Arc<StateHandle>,
	sink: Arc<dyn NoteSink>,
	request: TemplateSaveRequest,
) -> Result<TemplateReport, EngineError> {
	let ops = ForeignRepository::new(repository);
	let repository = engine::ops::Repository {
		ops: &ops,
		versions: versions.core(),
		state: state.core(),
	};
	let sink = ForeignSink::new(sink);
	let outcome = engine::lifecycle::save_template(
		&repository,
		&sink,
		&engine::lifecycle::TemplateRequest {
			folder_path: &request.folder_path,
			filename: &request.filename,
			title: request.title.as_deref(),
			text: &request.text,
		},
	)?;

	Ok(match outcome {
		engine::lifecycle::TemplateOutcome::Saved {
			filename,
			path,
			modified,
		} => TemplateReport::Saved {
			filename,
			path,
			modified,
		},
		engine::lifecycle::TemplateOutcome::DuplicateTitle => TemplateReport::DuplicateTitle,
		engine::lifecycle::TemplateOutcome::Missing => TemplateReport::Missing,
	})
}
