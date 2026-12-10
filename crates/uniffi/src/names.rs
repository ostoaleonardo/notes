use crate::records::{
	DecomposeReport, EngineError, MergeReport, NoteFieldsRequest, NotePartsRecord,
};

#[uniffi::export]
pub fn compose_note(fields: NoteFieldsRequest, body: String) -> Result<String, EngineError> {
	Ok(engine::syntax::compose(&fields.try_into()?, &body))
}

#[uniffi::export]
pub fn decompose_note(content: String) -> DecomposeReport {
	engine::syntax::decompose(&content).into()
}

#[uniffi::export]
pub fn validate_relative_path(path: String) -> Result<(), EngineError> {
	Ok(engine::repository::validate_relative_path(&path)?)
}

#[uniffi::export]
pub fn attachment_filename(mime_type: Option<String>, source: String) -> String {
	engine::names::attachment_filename(mime_type.as_deref(), &source)
}

#[uniffi::export]
pub fn sanitize_filename(title: String, extension: String) -> String {
	engine::names::sanitize_filename(&title, &extension)
}

#[uniffi::export]
pub fn unique_filename(
	existing: Vec<String>,
	stem: String,
	extension: String,
	current: Option<String>,
) -> String {
	engine::names::unique_name(&existing, &stem, &extension, current.as_deref())
}

#[uniffi::export]
pub fn title_taken(existing: Vec<String>, title: String, current: Option<String>) -> bool {
	engine::names::title_taken(&existing, &title, current.as_deref())
}

#[uniffi::export]
pub fn merge_note(
	base: NotePartsRecord,
	mine: NotePartsRecord,
	theirs: NotePartsRecord,
) -> MergeReport {
	engine::merge::merge_note(&base.into(), &mine.into(), &theirs.into()).into()
}

#[uniffi::export]
pub fn has_link_breaking_chars(title: String) -> bool {
	engine::names::has_link_breaking_chars(&title)
}
