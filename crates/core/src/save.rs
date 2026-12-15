use crate::engine::Engine;
use crate::error::Result;
use crate::model::{FileStamp, NoteInput, SaveOutcome, SaveRequest};
use crate::source::NoteSink;
use crate::versions::HistoryMove;

impl Engine {
	pub fn save_note(
		&self,
		folder_path: &str,
		sink: &dyn NoteSink,
		filename: &str,
		text: &str,
		expected_modified: Option<i64>,
	) -> Result<SaveOutcome> {
		let request = SaveRequest {
			filename: filename.to_string(),
			text: text.to_string(),
			expected_modified,
		};

		let mut outcomes = self.save_notes(folder_path, sink, &[request])?;

		Ok(outcomes.remove(0))
	}

	pub fn save_notes(
		&self,
		folder_path: &str,
		sink: &dyn NoteSink,
		requests: &[SaveRequest],
	) -> Result<Vec<SaveOutcome>> {
		let mut outcomes = Vec::with_capacity(requests.len());
		let mut inputs = Vec::new();

		for request in requests {
			match put(sink, request) {
				Ok(Put::Rejected(outcome)) => outcomes.push(outcome),
				Ok(Put::Written(stamp)) => {
					inputs.push(note_input(&request.filename, &request.text, &stamp));
					outcomes.push(SaveOutcome::Saved(stamp));
				}
				Err(error) => outcomes.push(SaveOutcome::Failed(error.to_string())),
			}
		}

		if !inputs.is_empty() {
			self.write(folder_path, inputs)?;
		}

		Ok(outcomes)
	}

	pub fn rename_note(
		&self,
		folder_path: &str,
		sink: &dyn NoteSink,
		from: &str,
		to: &str,
		text: &str,
		history: Option<&HistoryMove<'_>>,
	) -> Result<SaveOutcome> {
		if sink.stat(to)?.is_some() {
			return Ok(SaveOutcome::Conflict { disk_modified: 0 });
		}

		let created = self.created_of(folder_path, from)?;

		rename_file(sink, from, to, history)?;

		let stamp = self
			.store(folder_path, sink, to, text, created)
			.inspect_err(|_| restore_file(sink, from, to, history))?;

		self.remove(folder_path, &[from.to_string()])?;

		Ok(SaveOutcome::Saved(stamp))
	}

	pub fn delete_note(
		&self,
		folder_path: &str,
		sink: &dyn NoteSink,
		filename: &str,
	) -> Result<()> {
		sink.delete(filename)?;
		self.remove(folder_path, &[filename.to_string()])
	}

	fn store(
		&self,
		folder_path: &str,
		sink: &dyn NoteSink,
		filename: &str,
		text: &str,
		created: Option<i64>,
	) -> Result<FileStamp> {
		let stamp = sink.write(filename, text)?;
		let input = NoteInput {
			created,
			..note_input(filename, text, &stamp)
		};

		self.write(folder_path, vec![input])?;

		Ok(stamp)
	}
}

pub(crate) fn rename_file(
	sink: &dyn NoteSink,
	from: &str,
	to: &str,
	history: Option<&HistoryMove<'_>>,
) -> Result<()> {
	sink.rename(from, to)?;

	if let Some(history) = history
		&& let Err(error) = history.versions.replace(history.from_path, history.to_path)
	{
		let _ = sink.rename(to, from);

		return Err(error);
	}

	Ok(())
}

pub(crate) fn restore_file(
	sink: &dyn NoteSink,
	from: &str,
	to: &str,
	history: Option<&HistoryMove<'_>>,
) {
	if let Some(history) = history {
		let _ = history.versions.replace(history.to_path, history.from_path);
	}

	let _ = sink.rename(to, from);
}

enum Put {
	Rejected(SaveOutcome),
	Written(FileStamp),
}

fn put(sink: &dyn NoteSink, request: &SaveRequest) -> Result<Put> {
	let rejection = check(sink, request)?;

	match rejection {
		Some(outcome) => Ok(Put::Rejected(outcome)),
		None => Ok(Put::Written(sink.write(&request.filename, &request.text)?)),
	}
}

fn check(sink: &dyn NoteSink, request: &SaveRequest) -> Result<Option<SaveOutcome>> {
	let on_disk = sink.stat(&request.filename)?;

	Ok(match (on_disk, request.expected_modified) {
		(Some(stamp), Some(expected)) if stamp.modified != expected => {
			Some(SaveOutcome::Conflict {
				disk_modified: stamp.modified,
			})
		}
		(Some(stamp), None) => Some(SaveOutcome::Conflict {
			disk_modified: stamp.modified,
		}),
		(None, Some(_)) => Some(SaveOutcome::Missing),
		_ => None,
	})
}

fn note_input(filename: &str, text: &str, stamp: &FileStamp) -> NoteInput {
	NoteInput {
		filename: filename.to_string(),
		modified: stamp.modified,
		size: stamp.size,
		text: text.to_string(),
		created: None,
	}
}
