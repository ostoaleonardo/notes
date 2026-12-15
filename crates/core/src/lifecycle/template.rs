use super::{join, markdown_names, note_filename};
use crate::error::Result;
use crate::names::{Rename, check_rename};
use crate::ops::Repository;
use crate::save::{rename_file, restore_file};
use crate::source::NoteSink;
use crate::versions::HistoryMove;

pub struct TemplateRequest<'a> {
	pub folder_path: &'a str,
	pub filename: &'a str,
	pub title: Option<&'a str>,
	pub text: &'a str,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum TemplateOutcome {
	Saved {
		filename: String,
		path: String,
		modified: i64,
	},
	DuplicateTitle,
	Missing,
}

pub fn save_template(
	repository: &Repository<'_>,
	sink: &dyn NoteSink,
	request: &TemplateRequest<'_>,
) -> Result<TemplateOutcome> {
	let TemplateRequest {
		folder_path,
		filename: previous,
		title,
		text,
	} = *request;

	if sink.stat(previous)?.is_none() {
		return Ok(TemplateOutcome::Missing);
	}

	let mut filename = previous.to_string();

	if let Some(title) = title {
		let next = note_filename(title);
		let names = markdown_names(repository.ops, folder_path)?;

		match check_rename(&names, previous, &next) {
			Rename::Unchanged => {}
			Rename::Allowed => filename = next,
			Rename::Rejected => return Ok(TemplateOutcome::DuplicateTitle),
		}
	}

	let from_path = join(folder_path, previous);
	let path = join(folder_path, &filename);

	let modified = if filename == previous {
		sink.write(&filename, text)?.modified
	} else {
		let history = HistoryMove {
			versions: repository.versions,
			from_path: &from_path,
			to_path: &path,
		};

		rename_file(sink, previous, &filename, Some(&history))?;

		let stamp = sink
			.write(&filename, text)
			.inspect_err(|_| restore_file(sink, previous, &filename, Some(&history)))?;
		let _ = repository.state.rewrite_paths(&from_path, &path);

		stamp.modified
	};

	Ok(TemplateOutcome::Saved {
		filename,
		path,
		modified,
	})
}
