use crate::Engine;
use crate::records::EngineError;
use engine::attachments::{AttachmentEntry, AttachmentSetting, FileRow, Location};

#[uniffi::remote(Record)]
pub struct AttachmentEntry {
	pub uri: String,
	pub filename: String,
	pub folder: String,
}

#[uniffi::remote(Record)]
pub struct FileRow {
	pub id: String,
	pub uri: String,
	pub folder: String,
	pub filename: String,
	pub name: String,
	pub extension: String,
	pub kind: String,
	pub mime_type: String,
}

#[derive(uniffi::Record)]
pub struct LocalizedBodyRecord {
	pub text: String,
	pub uris: Vec<String>,
}

#[derive(uniffi::Record)]
pub struct RetargetRecord {
	pub path: String,
	pub text: String,
	pub modified: i64,
}

#[derive(uniffi::Record)]
pub struct AttachmentSettingRecord {
	pub location: String,
	pub folder_name: String,
}

fn setting(location: &str, folder_name: String) -> AttachmentSetting {
	AttachmentSetting {
		location: Location::parse(location),
		folder_name,
	}
}

#[uniffi::export]
pub fn sanitize_attachment_folder(name: String) -> String {
	engine::attachments::sanitize_folder_name(&name)
}

#[uniffi::export]
pub fn decode_attachment_path(path: String) -> AttachmentSettingRecord {
	let decoded = engine::attachments::decode_path(&path);

	AttachmentSettingRecord {
		location: decoded.location.as_str().to_string(),
		folder_name: decoded.folder_name,
	}
}

#[uniffi::export]
pub fn encode_attachment_path(location: String, folder_name: String) -> String {
	engine::attachments::encode_path(&setting(&location, folder_name))
}

#[uniffi::export]
pub fn resolve_attachment_target(
	location: String,
	folder_name: String,
	note_folder: String,
) -> String {
	engine::attachments::resolve_target(&setting(&location, folder_name), &note_folder)
}

#[uniffi::export]
pub fn list_attachments(
	root_path: String,
	locale_tag: String,
) -> Result<Vec<FileRow>, EngineError> {
	let keys = engine::collation::SortKeys::new(&locale_tag)?;
	let entries = engine::attachments::list_entries(&root_path);

	Ok(engine::attachments::file_rows(&entries, &keys))
}

#[uniffi::export]
pub fn find_attachment_index(
	folders: Vec<String>,
	filenames: Vec<String>,
	target: String,
) -> Option<u32> {
	engine::attachments::find_file_index(
		folders
			.iter()
			.map(String::as_str)
			.zip(filenames.iter().map(String::as_str)),
		&target,
	)
	.and_then(|index| u32::try_from(index).ok())
}

#[uniffi::export]
impl Engine {
	pub fn refresh_attachments(&self, root_path: String) -> Result<(), EngineError> {
		Ok(self.inner.refresh_attachments(&root_path)?)
	}

	pub fn resolve_files(
		&self,
		root_path: String,
		note_path: String,
		references: Vec<String>,
	) -> Result<Vec<Option<String>>, EngineError> {
		Ok(self
			.inner
			.resolve_files(&root_path, &note_path, &references)?)
	}

	pub fn localize_images(
		&self,
		root_path: String,
		note_path: String,
		body: String,
	) -> Result<LocalizedBodyRecord, EngineError> {
		let found = self.inner.localize_images(&root_path, &note_path, &body)?;

		Ok(LocalizedBodyRecord {
			text: found.text,
			uris: found.uris,
		})
	}

	pub fn plan_file_retargets(
		&self,
		root_path: String,
		from: String,
		to: String,
	) -> Result<Vec<RetargetRecord>, EngineError> {
		let reader = engine::source::RootReader::new(&root_path);

		Ok(self
			.inner
			.plan_file_retargets(&root_path, &from, &to, &reader)?
			.into_iter()
			.map(|found| RetargetRecord {
				path: found.path,
				text: found.text,
				modified: found.modified,
			})
			.collect())
	}
}
