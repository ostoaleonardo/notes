mod block;
mod constants;
mod lines;
mod section;
mod service;

pub use service::EmbedSource;

use block::extract_block;
use constants::BLOCK_ANCHOR_PREFIX;
use section::extract_section;

pub fn extract_source(text: &str, anchor: &str) -> Option<String> {
	if anchor.is_empty() {
		return Some(text.to_string());
	}

	match anchor.strip_prefix(BLOCK_ANCHOR_PREFIX) {
		Some(id) => extract_block(text, id),
		None => extract_section(text, anchor),
	}
}
