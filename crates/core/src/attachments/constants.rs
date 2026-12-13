pub const DEFAULT_FOLDER: &str = "files";
pub const ROOT_PATH: &str = "/";
pub const SAME_FOLDER_PATH: &str = "./";
pub const FOLDER_SEPARATOR: char = '/';
pub const EXTENSION_SEPARATOR: char = '.';
pub const ANCHOR_SEPARATOR: char = '#';
pub const HIDDEN_PREFIX: char = '.';
pub const NOTE_EXTENSION: &str = ".md";
pub const CURRENT_DIRECTORY: &str = ".";
pub const PARENT_DIRECTORY: &str = "..";
pub const INVALID_FOLDER_CHARS: [char; 9] = ['\\', '/', ':', '*', '?', '"', '<', '>', '|'];
pub const FILE_ID_PREFIX: &str = "file:";

pub mod location {
	pub const REPOSITORY: &str = "repository";
	pub const SAME_FOLDER: &str = "same";
	pub const SUBFOLDER: &str = "subfolder";
	pub const FOLDER: &str = "folder";
}

pub mod kind {
	pub const IMAGE: &str = "image";
	pub const AUDIO: &str = "audio";
	pub const VIDEO: &str = "video";
	pub const PDF: &str = "pdf";
	pub const TEXT: &str = "text";
}

pub const FILE_TYPES: &[(&str, &str, &str)] = &[
	("png", kind::IMAGE, "image/png"),
	("jpg", kind::IMAGE, "image/jpeg"),
	("jpeg", kind::IMAGE, "image/jpeg"),
	("gif", kind::IMAGE, "image/gif"),
	("webp", kind::IMAGE, "image/webp"),
	("svg", kind::IMAGE, "image/svg+xml"),
	("bmp", kind::IMAGE, "image/bmp"),
	("avif", kind::IMAGE, "image/avif"),
	("mp3", kind::AUDIO, "audio/mpeg"),
	("wav", kind::AUDIO, "audio/wav"),
	("m4a", kind::AUDIO, "audio/mp4"),
	("ogg", kind::AUDIO, "audio/ogg"),
	("flac", kind::AUDIO, "audio/flac"),
	("3gp", kind::AUDIO, "audio/3gpp"),
	("mp4", kind::VIDEO, "video/mp4"),
	("webm", kind::VIDEO, "video/webm"),
	("ogv", kind::VIDEO, "video/ogg"),
	("mov", kind::VIDEO, "video/quicktime"),
	("mkv", kind::VIDEO, "video/x-matroska"),
	("pdf", kind::PDF, "application/pdf"),
	("txt", kind::TEXT, "text/plain"),
];
pub const FILE_URI_PREFIX: &str = "file://";
pub const URI_UNRESERVED: &[u8] = b"_-!.~'()*/";
