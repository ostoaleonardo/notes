use crate::records::{BlockColumnsReport, BlockIndexReport, ReadHeadingReport, ReadWindowReport};
use std::sync::Arc;

#[derive(uniffi::Object)]
pub struct ReadDocument(engine::syntax::ReadDocument);

#[uniffi::export]
impl ReadDocument {
	#[uniffi::constructor]
	pub fn open(text: String, target_bytes: u64, max_bytes: u64) -> Arc<Self> {
		let options = engine::syntax::BlockOptions {
			target_bytes: target_bytes as usize,
			max_bytes: max_bytes as usize,
		};

		Arc::new(Self(engine::syntax::ReadDocument::open(text, options)))
	}

	pub fn columns(&self) -> BlockColumnsReport {
		self.0.columns().into()
	}

	pub fn window(&self, position: u64) -> Option<ReadWindowReport> {
		self.0.window(position as usize).map(Into::into)
	}

	pub fn footnote_block(&self, number: u64) -> Option<u64> {
		let block = self.0.footnote_block(number as usize);

		block.map(|block| block as u64)
	}

	pub fn heading(
		&self,
		anchor: Option<String>,
		position: Option<u64>,
	) -> Option<ReadHeadingReport> {
		let position = position.map(|position| position as usize);

		self.0.heading(anchor.as_deref(), position).map(Into::into)
	}
}

#[uniffi::export]
pub fn scan_note_blocks(text: String, target_bytes: u64, max_bytes: u64) -> BlockIndexReport {
	engine::syntax::scan_blocks(
		&text,
		engine::syntax::BlockOptions {
			target_bytes: target_bytes as usize,
			max_bytes: max_bytes as usize,
		},
	)
	.into()
}
