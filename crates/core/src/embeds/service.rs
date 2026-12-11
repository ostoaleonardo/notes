use super::constants::MAX_DEPTH;
use super::extract_source;
use crate::connections::is_file_link_target;
use crate::engine::{Engine, linked_notes, read_bodies};
use crate::error::Result;
use crate::links::{LinkNote, NoteIndex};
use crate::source::NoteReader;
use crate::syntax::code_segments;
use crate::syntax::patterns::{EMBED, EMBED_TARGET_GROUP};
use std::collections::{HashMap, HashSet};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct EmbedSource {
	pub target: String,
	pub path: String,
	pub title: String,
	pub anchor: String,
	pub text: String,
}

fn embed_targets(text: &str) -> Vec<String> {
	let mut targets = Vec::new();
	let mut cursor = 0;

	let mut scan = |segment: &str| {
		for found in EMBED.captures_iter(segment) {
			let target = found[EMBED_TARGET_GROUP].trim();

			if !is_file_link_target(target) {
				targets.push(target.to_string());
			}
		}
	};

	for code in code_segments(text) {
		scan(&text[cursor..code.start]);
		cursor = code.end;
	}

	scan(&text[cursor..]);
	targets
}

impl Engine {
	pub fn embed_sources(
		&self,
		overlay: &[LinkNote],
		self_path: Option<&str>,
		texts: &[String],
		reader: &dyn NoteReader,
	) -> Result<Vec<Option<EmbedSource>>> {
		let found = self.expand_targets(overlay, self_path, texts, reader, 1)?;

		Ok(texts
			.iter()
			.map(|text| found.iter().find(|source| source.target == *text).cloned())
			.collect())
	}

	pub fn collect_embeds(
		&self,
		overlay: &[LinkNote],
		self_path: Option<&str>,
		text: &str,
		reader: &dyn NoteReader,
	) -> Result<Vec<EmbedSource>> {
		let targets = embed_targets(text);

		self.expand_targets(overlay, self_path, &targets, reader, MAX_DEPTH)
	}

	fn expand_targets(
		&self,
		overlay: &[LinkNote],
		self_path: Option<&str>,
		first: &[String],
		reader: &dyn NoteReader,
		depth: usize,
	) -> Result<Vec<EmbedSource>> {
		let index = self.open()?;
		let (notes, folders) = linked_notes(&index, overlay)?;
		let resolver = NoteIndex::new(&notes);
		let mut bodies: HashMap<String, String> = HashMap::new();
		let mut sources: Vec<EmbedSource> = Vec::new();
		let mut known: HashSet<String> = HashSet::new();
		let mut targets: Vec<String> = first.to_vec();

		for _ in 0..depth {
			let mut resolved = Vec::new();

			for target in targets.drain(..) {
				if !known.insert(target.clone()) {
					continue;
				}

				let found = resolver.resolve(&target, &folders, self_path);

				if let Some(position) = found
					.note
					.filter(|p| Some(notes[*p].path.as_str()) != self_path)
				{
					resolved.push((target, position, found.anchor));
				}
			}

			let missing: Vec<String> = resolved
				.iter()
				.map(|(_, position, _)| notes[*position].path.clone())
				.filter(|path| !bodies.contains_key(path))
				.collect::<HashSet<_>>()
				.into_iter()
				.collect();

			for (path, body) in missing.iter().zip(read_bodies(reader, &missing)?) {
				bodies.insert(path.clone(), body);
			}

			for (target, position, anchor) in resolved {
				let note = &notes[position];
				let Some(text) = extract_source(&bodies[&note.path], &anchor) else {
					continue;
				};

				targets.extend(embed_targets(&text));
				sources.push(EmbedSource {
					target,
					path: note.path.clone(),
					title: note.title.clone(),
					anchor,
					text,
				});
			}
		}

		Ok(sources)
	}
}
