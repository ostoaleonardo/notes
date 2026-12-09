pub mod constants;
mod fs;
mod fs_sink;
pub(crate) mod percent;
mod sink;

pub use fs::{FsSource, RootReader};
pub use fs_sink::FsSink;
pub use sink::NoteSink;

use crate::error::Result;
use crate::model::{NoteFile, SourceFile};

pub trait NoteReader: Send + Sync {
	fn read(&self, files: &[&NoteFile]) -> Result<Vec<Option<String>>>;
}

pub trait NoteSource: NoteReader {
	fn scan(&self) -> Result<Vec<SourceFile>>;
}
