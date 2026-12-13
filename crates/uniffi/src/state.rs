use crate::records::EngineError;
use engine::state::documents;

#[uniffi::export]
pub fn state_normalize(name: String, json: String) -> Result<String, EngineError> {
	Ok(documents::normalize(&name, &json)?)
}

#[uniffi::export]
pub fn state_apply(
	name: String,
	json: String,
	action: String,
) -> Result<Option<String>, EngineError> {
	Ok(documents::apply(&name, &json, &action)?)
}
