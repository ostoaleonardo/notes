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
pub struct AttachmentSettingRecord {
	pub location: String,
	pub folder_name: String,
}

#[derive(uniffi::Record)]
pub struct AttachmentListing {
	pub files: Vec<FileRow>,
	pub media: Vec<AttachmentEntry>,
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
pub fn is_attachment_entry(name: String, is_directory: bool) -> bool {
	engine::attachments::is_attachment_entry(&name, is_directory)
}

#[uniffi::export]
pub fn attachment_listing(
	entries: Vec<AttachmentEntry>,
	locale_tag: String,
) -> Result<AttachmentListing, EngineError> {
	let keys = engine::collation::SortKeys::new(&locale_tag)?;

	Ok(AttachmentListing {
		files: engine::attachments::file_rows(&entries, &keys),
		media: engine::attachments::media_entries(&entries),
	})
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
