uniffi::setup_scaffolding!("engine");

mod attachments;
mod blocks;
mod connections;
mod constants;
mod headings;
mod index;
mod lifecycle;
mod links;
mod names;
mod notes;
mod ops;
mod records;
mod repository;
mod search;
mod source;
mod state;
mod sync;
mod templates;
#[cfg(test)]
mod tests;

use records::EngineError;

#[derive(uniffi::Object)]
pub struct Engine {
	pub(crate) inner: engine::engine::Engine,
}

#[uniffi::export]
impl Engine {
	#[uniffi::constructor]
	pub fn new(database_path: String, locale_tag: String) -> Result<Self, EngineError> {
		Ok(Self {
			inner: engine::engine::Engine::new(database_path, &locale_tag)?,
		})
	}
}
