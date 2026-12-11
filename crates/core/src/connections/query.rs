use super::constants::{FOLDER_SEPARATOR, FULL_PERCENT, PERCENT_SCALE, ROOT_ID, TOP_TAGS, section};
use super::graph::{Graph, Target};
use super::model::{
	Caption, Card, Entity, Kind, Pending, Relation, Satellite, SatelliteEntry, SatellitePage,
	Section, Summary,
};
use crate::collation::SortKeys;
use std::collections::{HashMap, HashSet};

impl Graph {
	pub fn root(&self) -> Entity {
		Entity::new(Kind::Root, ROOT_ID)
	}

	pub fn exists(&self, entity: &Entity) -> bool {
		match entity.kind {
			Kind::Root => true,
			Kind::Note => self.by_path.contains_key(&entity.id),
			Kind::File => self.file_by_id.contains_key(&entity.id),
			Kind::Tag => self.tag_notes.contains_key(&entity.id),
			Kind::Missing => self.unresolved.contains_key(&entity.id),
			Kind::Folder => self.folders.contains(&entity.id),
		}
	}

	pub fn title(&self, entity: &Entity) -> String {
		match entity.kind {
			Kind::Root => self.root_name.clone(),
			Kind::Note => self
				.by_path
				.get(&entity.id)
				.map(|position| self.notes[*position].title.clone())
				.unwrap_or_default(),
			Kind::File => self
				.file_by_id
				.get(&entity.id)
				.map(|position| self.files[*position].filename.clone())
				.unwrap_or_default(),
			Kind::Missing => self
				.unresolved
				.get(&entity.id)
				.map(|entry| entry.title.clone())
				.unwrap_or_default(),
			Kind::Folder => entity
				.id
				.split(FOLDER_SEPARATOR)
				.rfind(|segment| !segment.is_empty())
				.unwrap_or_default()
				.to_string(),
			Kind::Tag => entity.id.clone(),
		}
	}

	fn caption(&self, entity: &Entity) -> Caption {
		match entity.kind {
			Kind::Note => Caption::Text(
				self.or_root(
					self.by_path
						.get(&entity.id)
						.map(|position| self.notes[*position].folder.as_str())
						.unwrap_or_default(),
				),
			),
			Kind::Missing => Caption::Missing,
			Kind::File => Caption::Text(
				self.or_root(
					self.file_by_id
						.get(&entity.id)
						.map(|position| self.files[*position].folder.as_str())
						.unwrap_or_default(),
				),
			),
			Kind::Root => Caption::Notes(count(self.notes.len())),
			Kind::Tag => Caption::Notes(count(self.tag_notes.get(&entity.id).map_or(0, Vec::len))),
			Kind::Folder => {
				Caption::Notes(self.folder_counts.get(&entity.id).copied().unwrap_or(0))
			}
		}
	}

	fn or_root(&self, folder: &str) -> String {
		if folder.is_empty() {
			self.root_name.clone()
		} else {
			folder.to_string()
		}
	}

	pub fn card(&self, entity: &Entity) -> Card {
		Card {
			title: self.title(entity),
			caption: self.caption(entity),
			entity: entity.clone(),
		}
	}

	pub fn cards(&self, entities: &[Entity]) -> Vec<Card> {
		entities
			.iter()
			.filter(|entity| self.exists(entity))
			.map(|entity| self.card(entity))
			.collect()
	}

	fn note_entity(&self, position: usize) -> Entity {
		Entity::new(Kind::Note, self.notes[position].path.clone())
	}

	fn file_entity(&self, position: usize) -> Entity {
		Entity::new(Kind::File, self.files[position].id.clone())
	}

	fn sort_key(&self, entity: &Entity, keys: &SortKeys) -> String {
		match entity.kind {
			Kind::Note => self
				.by_path
				.get(&entity.id)
				.map(|position| self.notes[*position].key.clone())
				.unwrap_or_default(),
			Kind::File => self
				.file_by_id
				.get(&entity.id)
				.map(|position| self.files[*position].key.clone())
				.unwrap_or_default(),
			_ => keys.key(&self.title(entity)),
		}
	}

	fn sorted(&self, entities: Vec<Entity>, keys: &SortKeys) -> Vec<Entity> {
		let mut keyed: Vec<(String, Entity)> = entities
			.into_iter()
			.map(|entity| (self.sort_key(&entity, keys), entity))
			.collect();

		keyed.sort_by(|a, b| a.0.cmp(&b.0));
		keyed.into_iter().map(|(_, entity)| entity).collect()
	}

	fn note_entities(&self, positions: &[usize], keys: &SortKeys) -> Vec<Entity> {
		let entities = positions
			.iter()
			.map(|position| self.note_entity(*position))
			.collect();

		self.sorted(unique_entities(entities), keys)
	}

	fn file_entities(&self, positions: &[usize], keys: &SortKeys) -> Vec<Entity> {
		let entities = positions
			.iter()
			.map(|position| self.file_entity(*position))
			.collect();

		self.sorted(unique_entities(entities), keys)
	}

	fn tag_entities(tags: impl IntoIterator<Item = String>) -> Vec<Entity> {
		tags.into_iter()
			.map(|tag| Entity::new(Kind::Tag, tag))
			.collect()
	}

	fn tags_of(&self, positions: &[usize]) -> Vec<String> {
		positions
			.iter()
			.flat_map(|position| self.notes[*position].tags.iter().cloned())
			.collect()
	}

	fn files_of(&self, positions: &[usize]) -> Vec<usize> {
		let mut seen = HashSet::new();

		positions
			.iter()
			.flat_map(|position| self.notes[*position].files.iter().copied())
			.filter(|file| seen.insert(*file))
			.collect()
	}

	fn rank_tags(&self, tags: Vec<String>, keys: &SortKeys) -> Vec<Entity> {
		let mut counts: HashMap<String, usize> = HashMap::new();

		for tag in tags {
			*counts.entry(tag).or_default() += 1;
		}

		let mut ranked: Vec<(String, usize, String)> = counts
			.into_iter()
			.map(|(tag, total)| {
				let key = keys.key(&tag);
				(tag, total, key)
			})
			.collect();

		ranked.sort_by(|a, b| b.1.cmp(&a.1).then_with(|| a.2.cmp(&b.2)));
		ranked.truncate(TOP_TAGS);

		Self::tag_entities(ranked.into_iter().map(|(tag, _, _)| tag))
	}

	fn sorted_tags(tags: Vec<String>) -> Vec<String> {
		let mut unique: Vec<String> = unique_values(tags);
		unique.sort();
		unique
	}

	fn child_folders(&self, parent: &str, keys: &SortKeys) -> Vec<Entity> {
		let ids = self
			.children
			.get(parent)
			.map(|children| children.folders.clone())
			.unwrap_or_default();

		self.sorted(
			ids.into_iter()
				.map(|id| Entity::new(Kind::Folder, id))
				.collect(),
			keys,
		)
	}

	fn notes_inside(&self, folder: &str) -> Vec<usize> {
		let prefix = format!("{folder}{FOLDER_SEPARATOR}");

		(0..self.notes.len())
			.filter(|position| {
				let current = &self.notes[*position].folder;
				current == folder || current.starts_with(&prefix)
			})
			.collect()
	}

	fn out_entities(&self, position: usize, keys: &SortKeys) -> Vec<Entity> {
		let targets = self.notes[position]
			.outgoing
			.iter()
			.map(|target| match target {
				Target::Note(note) => self.note_entity(*note),
				Target::Missing(key) => Entity::new(Kind::Missing, key.clone()),
			})
			.collect();

		self.sorted(unique_entities(targets), keys)
	}

	fn section(&self, key: &'static str, entities: Vec<Entity>) -> Section {
		Section {
			key,
			cards: entities.iter().map(|entity| self.card(entity)).collect(),
		}
	}

	pub fn relations(&self, entity: &Entity, keys: &SortKeys) -> Vec<Section> {
		let sections: Vec<(&'static str, Vec<Entity>)> = match entity.kind {
			Kind::Note => self.note_relations(entity, keys),
			Kind::Missing => vec![(
				section::LINKS_IN,
				self.note_entities(&self.missing_sources(&entity.id), keys),
			)],
			Kind::Tag => self.tag_relations(entity, keys),
			Kind::File => self.file_relations(entity, keys),
			Kind::Folder => self.folder_relations(entity, keys),
			Kind::Root => self.root_relations(keys),
		};

		sections
			.into_iter()
			.filter(|(_, entities)| !entities.is_empty())
			.map(|(key, entities)| self.section(key, entities))
			.collect()
	}

	fn missing_sources(&self, id: &str) -> Vec<usize> {
		self.unresolved
			.get(id)
			.map(|entry| entry.sources.clone())
			.unwrap_or_default()
	}

	fn note_relations(&self, entity: &Entity, keys: &SortKeys) -> Vec<(&'static str, Vec<Entity>)> {
		let Some(position) = self.by_path.get(&entity.id).copied() else {
			return Vec::new();
		};
		let note = &self.notes[position];

		vec![
			(section::LINKS_OUT, self.out_entities(position, keys)),
			(
				section::LINKS_IN,
				self.note_entities(&self.incoming[position], keys),
			),
			(section::TAGS, Self::tag_entities(note.tags.iter().cloned())),
			(section::FILES, self.file_entities(&note.files, keys)),
		]
	}

	fn tag_relations(&self, entity: &Entity, keys: &SortKeys) -> Vec<(&'static str, Vec<Entity>)> {
		let positions = self.tag_notes.get(&entity.id).cloned().unwrap_or_default();
		let related: Vec<String> = unique_values(self.tags_of(&positions))
			.into_iter()
			.filter(|tag| *tag != entity.id)
			.collect();

		vec![
			(section::NOTES, self.note_entities(&positions, keys)),
			(
				section::RELATED_TAGS,
				Self::tag_entities(Self::sorted_tags(related)),
			),
			(
				section::FILES,
				self.file_entities(&self.files_of(&positions), keys),
			),
		]
	}

	fn file_relations(&self, entity: &Entity, keys: &SortKeys) -> Vec<(&'static str, Vec<Entity>)> {
		let positions = self
			.file_by_id
			.get(&entity.id)
			.map(|file| self.file_notes[*file].clone())
			.unwrap_or_default();

		vec![
			(section::NOTES, self.note_entities(&positions, keys)),
			(
				section::TAGS,
				Self::tag_entities(Self::sorted_tags(self.tags_of(&positions))),
			),
		]
	}

	fn folder_relations(
		&self,
		entity: &Entity,
		keys: &SortKeys,
	) -> Vec<(&'static str, Vec<Entity>)> {
		let empty = Default::default();
		let children = self.children.get(&entity.id).unwrap_or(&empty);

		vec![
			(section::FOLDERS, self.child_folders(&entity.id, keys)),
			(section::NOTES, self.note_entities(&children.notes, keys)),
			(section::FILES, self.file_entities(&children.files, keys)),
			(
				section::TAGS,
				self.rank_tags(self.tags_of(&self.notes_inside(&entity.id)), keys),
			),
		]
	}

	fn root_relations(&self, keys: &SortKeys) -> Vec<(&'static str, Vec<Entity>)> {
		let everything: Vec<usize> = (0..self.notes.len()).collect();

		vec![
			(section::FOLDERS, self.child_folders("", keys)),
			(
				section::TAGS,
				self.rank_tags(self.tags_of(&everything), keys),
			),
		]
	}

	fn satellite_entries(&self, entity: &Entity, keys: &SortKeys) -> Vec<SatelliteEntry> {
		match entity.kind {
			Kind::Root => self.folder_satellites("", keys),
			Kind::Folder if self.folders.contains(&entity.id) => {
				self.folder_satellites(&entity.id, keys)
			}
			Kind::Folder => Vec::new(),
			Kind::Note => self.linked_satellites(entity, keys),
			Kind::Missing => plain(self.note_entities(&self.missing_sources(&entity.id), keys)),
			_ => {
				let positions = self.relation_notes(entity);
				plain(self.note_entities(&positions, keys))
			}
		}
	}

	fn satellite_card(&self, (entity, relation): &SatelliteEntry) -> Satellite {
		Satellite {
			card: self.card(entity),
			relation: *relation,
		}
	}

	pub fn satellites(&self, entity: &Entity, keys: &SortKeys) -> Vec<Satellite> {
		self.satellite_entries(entity, keys)
			.iter()
			.map(|entry| self.satellite_card(entry))
			.collect()
	}

	pub fn satellite_page(
		&self,
		entity: &Entity,
		keys: &SortKeys,
		page: usize,
		size: usize,
	) -> SatellitePage {
		let entries = self.satellite_entries(entity, keys);
		let total = entries.len();
		let size = size.max(1);
		let last = total.saturating_sub(1) / size;
		let page = page.min(last);

		SatellitePage {
			items: entries
				.iter()
				.skip(page * size)
				.take(size)
				.map(|entry| self.satellite_card(entry))
				.collect(),
			total,
			page,
		}
	}

	fn relation_notes(&self, entity: &Entity) -> Vec<usize> {
		match entity.kind {
			Kind::Tag => self.tag_notes.get(&entity.id).cloned().unwrap_or_default(),
			Kind::File => self
				.file_by_id
				.get(&entity.id)
				.map(|file| self.file_notes[*file].clone())
				.unwrap_or_default(),
			_ => Vec::new(),
		}
	}

	fn folder_satellites(&self, folder: &str, keys: &SortKeys) -> Vec<SatelliteEntry> {
		let Some(children) = self.children.get(folder) else {
			return Vec::new();
		};

		let folders = self.child_folders(folder, keys);
		let leaves: Vec<Entity> = children
			.notes
			.iter()
			.map(|position| self.note_entity(*position))
			.chain(
				children
					.files
					.iter()
					.map(|position| self.file_entity(*position)),
			)
			.collect();

		plain(
			folders
				.into_iter()
				.chain(self.sorted(leaves, keys))
				.collect(),
		)
	}

	fn linked_satellites(&self, entity: &Entity, keys: &SortKeys) -> Vec<SatelliteEntry> {
		let Some(position) = self.by_path.get(&entity.id).copied() else {
			return Vec::new();
		};

		let outgoing = self.out_entities(position, keys);
		let incoming = self.note_entities(&self.incoming[position], keys);
		let outgoing_keys: HashSet<&Entity> = outgoing.iter().collect();
		let incoming_keys: HashSet<&Entity> = incoming.iter().collect();

		let mut seen: HashSet<&Entity> = HashSet::new();

		outgoing
			.iter()
			.chain(incoming.iter())
			.filter(|item| seen.insert(item))
			.map(|item| {
				let relation = match (outgoing_keys.contains(item), incoming_keys.contains(item)) {
					(true, true) => Relation::Both,
					(true, false) => Relation::Out,
					_ => Relation::In,
				};

				(item.clone(), Some(relation))
			})
			.collect()
	}

	pub fn origin_options(&self, kind: Kind, keys: &SortKeys) -> Vec<Card> {
		let entities = match kind {
			Kind::Note => {
				let all: Vec<usize> = (0..self.notes.len()).collect();
				self.note_entities(&all, keys)
			}
			Kind::Tag => {
				let mut tags: Vec<String> = self.tag_notes.keys().cloned().collect();
				tags.sort();
				Self::tag_entities(tags)
			}
			Kind::File => {
				let all: Vec<usize> = (0..self.files.len()).collect();
				self.file_entities(&all, keys)
			}
			_ => {
				let mut ids: Vec<String> = self.folders.iter().cloned().collect();
				ids.sort();

				self.sorted(
					ids.into_iter()
						.map(|id| Entity::new(Kind::Folder, id))
						.collect(),
					keys,
				)
			}
		};

		entities.iter().map(|entity| self.card(entity)).collect()
	}

	fn orphan_positions(&self) -> Vec<usize> {
		(0..self.notes.len())
			.filter(|position| {
				let has_outgoing = self.notes[*position]
					.outgoing
					.iter()
					.any(|target| matches!(target, Target::Note(_)));

				!has_outgoing && self.incoming[*position].is_empty()
			})
			.collect()
	}

	pub fn summary(&self) -> Summary {
		let total = self.notes.len();
		let orphans = self.orphan_positions().len();
		let connected = total - orphans;
		let broken: HashSet<usize> = self
			.unresolved
			.values()
			.flat_map(|entry| entry.sources.iter().copied())
			.collect();

		let percent = if total == 0 {
			FULL_PERCENT
		} else {
			((connected as f64 / total as f64) * PERCENT_SCALE).round() as u32
		};

		Summary {
			total: count(total),
			connected: count(connected),
			percent,
			broken_notes: count(broken.len()),
			orphans: count(orphans),
			unresolved: count(self.unresolved.len()),
		}
	}

	pub fn pending(&self, tab: Pending, keys: &SortKeys) -> Vec<Card> {
		let entities = match tab {
			Pending::Orphans => self.sorted(
				self.orphan_positions()
					.into_iter()
					.map(|position| self.note_entity(position))
					.collect(),
				keys,
			),
			Pending::Unresolved => self.sorted(
				self.unresolved
					.keys()
					.map(|id| Entity::new(Kind::Missing, id.clone()))
					.collect(),
				keys,
			),
		};

		entities.iter().map(|entity| self.card(entity)).collect()
	}
}

fn plain(entities: Vec<Entity>) -> Vec<SatelliteEntry> {
	entities.into_iter().map(|entity| (entity, None)).collect()
}

fn count(value: usize) -> u32 {
	u32::try_from(value).unwrap_or(u32::MAX)
}

fn unique_entities(entities: Vec<Entity>) -> Vec<Entity> {
	let mut seen = HashSet::new();

	entities
		.into_iter()
		.filter(|entity| seen.insert(entity.clone()))
		.collect()
}

fn unique_values(values: Vec<String>) -> Vec<String> {
	let mut seen = HashSet::new();

	values
		.into_iter()
		.filter(|value| seen.insert(value.clone()))
		.collect()
}
