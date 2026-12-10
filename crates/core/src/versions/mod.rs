mod constants;
mod delta;
mod repository;
mod store;

pub(crate) use constants::{NOTES_FOLDER, VERSIONS_SUFFIX};

pub use delta::{Hunk, apply_line_delta, build_line_delta};
pub use repository::{HistoryMove, RepositoryVersions, VersionLimits};
pub use store::{NewVersion, commit_version};
