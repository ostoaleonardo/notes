use super::rename::{HeadingRename, find_renames, rename_heading_links};
use crate::engine::{Engine, linked_notes};
use crate::error::Result;
use crate::links::{LinkNote, NoteIndex};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HeadingPlan {
	pub renames: Vec<HeadingRename>,
	pub rewritten: Option<String>,
}

impl Engine {
	pub fn plan_heading_renames(
		&self,
		previous: &str,
		next: &str,
		path: &str,
		overlay: &[LinkNote],
	) -> Result<HeadingPlan> {
		let renames = find_renames(previous, next);

		if renames.is_empty() {
			return Ok(HeadingPlan {
				renames,
				rewritten: None,
			});
		}

		let index = self.open()?;
		let (notes, folders) = linked_notes(&index, overlay)?;
		let resolver = NoteIndex::new(&notes);
		let rewritten = rename_heading_links(next, path, &renames, &resolver, &folders, path);

		Ok(HeadingPlan {
			renames,
			rewritten: (rewritten != next).then_some(rewritten),
		})
	}

	pub fn rename_heading_links_in_bodies(
		&self,
		target_path: &str,
		renames: &[HeadingRename],
		bodies: &[String],
		paths: &[String],
		overlay: &[LinkNote],
	) -> Result<Vec<String>> {
		let index = self.open()?;
		let (notes, folders) = linked_notes(&index, overlay)?;
		let resolver = NoteIndex::new(&notes);

		Ok(bodies
			.iter()
			.zip(paths)
			.map(|(body, path)| {
				rename_heading_links(body, target_path, renames, &resolver, &folders, path)
			})
			.collect())
	}
}
