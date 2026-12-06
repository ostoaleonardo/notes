use crate::Engine;
use crate::records::{EngineError, RenameRequest, SaveReport};
use crate::repository::VersionsHandle;
use crate::source::{ForeignSink, NoteSink};
use engine::model::SaveRequest;
use engine::versions::HistoryMove;
use std::sync::Arc;

#[uniffi::export]
impl Engine {
	pub fn save_note(
		&self,
		folder_path: String,
		sink: Arc<dyn NoteSink>,
		filename: String,
		text: String,
		expected_modified: Option<i64>,
	) -> Result<SaveReport, EngineError> {
		let sink = ForeignSink::new(sink);

		Ok(self
			.inner
			.save_note(&folder_path, &sink, &filename, &text, expected_modified)?
			.into())
	}

	pub fn save_notes(
		&self,
		folder_path: String,
		sink: Arc<dyn NoteSink>,
		requests: Vec<SaveRequest>,
	) -> Result<Vec<SaveReport>, EngineError> {
		let sink = ForeignSink::new(sink);

		Ok(self
			.inner
			.save_notes(&folder_path, &sink, &requests)?
			.into_iter()
			.map(Into::into)
			.collect())
	}

	pub fn rename_note(
		&self,
		folder_path: String,
		sink: Arc<dyn NoteSink>,
		request: RenameRequest,
		versions: Option<Arc<VersionsHandle>>,
	) -> Result<SaveReport, EngineError> {
		let sink = ForeignSink::new(sink);
		let history = versions.as_ref().map(|handle| HistoryMove {
			versions: handle.core(),
			from_path: &request.from_path,
			to_path: &request.to_path,
		});

		Ok(self
			.inner
			.rename_note(
				&folder_path,
				&sink,
				&request.from,
				&request.to,
				&request.text,
				history.as_ref(),
			)?
			.into())
	}

	pub fn delete_note(
		&self,
		folder_path: String,
		sink: Arc<dyn NoteSink>,
		filename: String,
	) -> Result<(), EngineError> {
		let sink = ForeignSink::new(sink);

		Ok(self.inner.delete_note(&folder_path, &sink, &filename)?)
	}
}
