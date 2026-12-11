pub const ROOT_ID: &str = "root";
pub const FOLDER_SEPARATOR: char = '/';
pub const ANCHOR_SEPARATOR: char = '#';
pub const EXTENSION_SEPARATOR: char = '.';
pub const MISSING_PREFIX: &str = "missing:";
pub const NOTE_EXTENSION: &str = ".md";
pub const TOP_TAGS: usize = 8;
pub const PERCENT_SCALE: f64 = 100.0;
pub const FULL_PERCENT: u32 = 100;

pub const FILE_EXTENSIONS: &[&str] = &[
	"png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif", "mp3", "wav", "m4a", "ogg", "flac",
	"3gp", "mp4", "webm", "ogv", "mov", "mkv", "pdf", "txt",
];

pub mod kind {
	pub const ROOT: &str = "root";
	pub const NOTE: &str = "note";
	pub const FOLDER: &str = "folder";
	pub const FILE: &str = "file";
	pub const TAG: &str = "tag";
	pub const MISSING: &str = "missing";
}

pub mod section {
	pub const LINKS_OUT: &str = "out";
	pub const LINKS_IN: &str = "in";
	pub const TAGS: &str = "tags";
	pub const FILES: &str = "files";
	pub const NOTES: &str = "notes";
	pub const FOLDERS: &str = "folders";
	pub const RELATED_TAGS: &str = "related";
}

pub mod pending {
	pub const ORPHANS: &str = "orphans";
	pub const UNRESOLVED: &str = "unresolved";
}
