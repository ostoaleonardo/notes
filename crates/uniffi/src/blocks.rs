use crate::records::{BlockColumnsReport, BlockIndexReport};

#[uniffi::export]
pub fn scan_text_blocks(text: String, target_bytes: u64, max_bytes: u64) -> BlockColumnsReport {
	engine::syntax::scan_blocks_utf16(
		&text,
		engine::syntax::BlockOptions {
			target_bytes: target_bytes as usize,
			max_bytes: max_bytes as usize,
		},
	)
	.columns()
	.into()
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
