use super::prefilter::Sort;
use crate::collation::SortKeys;
use crate::convert::count_i64;
use crate::index::{Candidate, Facets};
use serde::Deserialize;
use serde_json::{Map, Value};
use std::cmp::Ordering;
use std::collections::HashSet;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnindexedNote {
	pub folder_path: String,
	pub filename: String,
	pub title: String,
	pub modified: i64,
	#[serde(default)]
	pub created: i64,
	#[serde(default)]
	pub size: i64,
	#[serde(default)]
	pub tags: Vec<String>,
	#[serde(default)]
	pub properties: Map<String, Value>,
}

pub struct Combined {
	pub candidates: Vec<Candidate>,
	pub facets: Facets,
}

struct Ranked {
	key: String,
	candidate: Candidate,
}

fn compare(sort: Sort, left: &Ranked, right: &Ranked) -> Ordering {
	let by_key = left.key.cmp(&right.key);
	let by_note_id = left.candidate.note_id.cmp(&right.candidate.note_id);
	let by_modified = left.candidate.modified.cmp(&right.candidate.modified);

	let by_created = left.candidate.created.cmp(&right.candidate.created);

	match sort {
		Sort::NameAsc => by_key.then(by_note_id),
		Sort::NameDesc => by_key.then(by_note_id).reverse(),
		Sort::ModifiedDesc => by_modified.reverse().then(by_key).then(by_note_id),
		Sort::ModifiedAsc => by_modified.then(by_key).then(by_note_id),
		Sort::CreatedDesc => by_created.reverse().then(by_key).then(by_note_id),
		Sort::CreatedAsc => by_created.then(by_key).then(by_note_id),
	}
}

fn synthetic_note_id(position: usize) -> i64 {
	-count_i64(position) - 1
}

pub fn combine(
	indexed: Vec<Candidate>,
	unindexed: Vec<UnindexedNote>,
	sort: Sort,
	keys: &SortKeys,
) -> Combined {
	if unindexed.is_empty() {
		return Combined {
			candidates: indexed,
			facets: Facets::default(),
		};
	}

	let replaced: HashSet<(String, String)> = unindexed
		.iter()
		.map(|note| (note.folder_path.clone(), note.filename.clone()))
		.collect();
	let mut facets = Facets::default();
	let mut ranked: Vec<Ranked> = indexed
		.into_iter()
		.filter(|candidate| {
			!replaced.contains(&(candidate.folder_path.clone(), candidate.filename.clone()))
		})
		.map(|candidate| Ranked {
			key: keys.key(&candidate.title),
			candidate,
		})
		.collect();

	for (position, note) in unindexed.into_iter().enumerate() {
		let note_id = synthetic_note_id(position);

		facets.tags.insert(note_id, note.tags);
		facets.properties.insert(note_id, note.properties);
		ranked.push(Ranked {
			key: keys.key(&note.title),
			candidate: Candidate {
				note_id,
				folder_path: note.folder_path,
				filename: note.filename,
				modified: note.modified,
				size: note.size,
				title: note.title,
				created: note.created,
			},
		});
	}

	ranked.sort_by(|left, right| compare(sort, left, right));

	Combined {
		candidates: ranked.into_iter().map(|entry| entry.candidate).collect(),
		facets,
	}
}
