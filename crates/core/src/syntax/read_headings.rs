use super::link_name;
use crate::headings::LocatedHeading;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HeadingLocation {
	pub block: usize,
	pub text: String,
	pub index_in_block: usize,
	pub occurrence: usize,
}

fn heading_name(text: &str) -> String {
	link_name::normalize(&text.split_whitespace().collect::<Vec<_>>().join(" "))
}

pub(super) fn locate_heading(
	headings: &[LocatedHeading],
	anchor: Option<&str>,
	position: Option<usize>,
) -> Option<HeadingLocation> {
	let position = match position {
		Some(position) => position,
		None => {
			let name = heading_name(anchor?);

			headings
				.iter()
				.position(|heading| heading_name(&heading.text) == name)?
		}
	};
	let heading = headings.get(position)?;
	let name = heading_name(&heading.text);
	let before: Vec<_> = headings[..position]
		.iter()
		.filter(|other| other.block == heading.block)
		.collect();

	Some(HeadingLocation {
		block: heading.block,
		text: heading.text.clone(),
		index_in_block: before.len(),
		occurrence: before
			.iter()
			.filter(|other| heading_name(&other.text) == name)
			.count(),
	})
}
