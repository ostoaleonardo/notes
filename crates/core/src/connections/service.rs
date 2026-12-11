use super::graph::Graph;
use super::model::{AttachmentFile, Card, Entity, Kind, Pending, SatellitePage, Section, Summary};
use crate::engine::Engine;
use crate::error::Result;
use std::sync::Arc;

#[derive(Default)]
pub struct ConnectionState {
	root_name: String,
	files: Vec<AttachmentFile>,
	context: u64,
	cached: Option<Cached>,
}

struct Cached {
	changes: u64,
	context: u64,
	graph: Arc<Graph>,
}

impl Engine {
	pub fn connections_set_context(&self, root_name: &str, files: Vec<AttachmentFile>) -> u64 {
		let mut state = self
			.connections
			.lock()
			.unwrap_or_else(|poisoned| poisoned.into_inner());

		if state.root_name != root_name || state.files != files {
			state.root_name = root_name.to_string();
			state.files = files;
			state.context += 1;
		}

		self.pool.changes() + state.context + 1
	}

	fn connection_graph(&self) -> Result<Arc<Graph>> {
		let mut state = self
			.connections
			.lock()
			.unwrap_or_else(|poisoned| poisoned.into_inner());
		let changes = self.pool.changes();

		if let Some(cached) = &state.cached
			&& cached.changes == changes
			&& cached.context == state.context
		{
			return Ok(Arc::clone(&cached.graph));
		}

		let records = self.open()?.connection_notes()?;
		let graph = Arc::new(Graph::build(
			&records,
			&state.files,
			&state.root_name,
			&self.sort_keys,
		));

		state.cached = Some(Cached {
			changes,
			context: state.context,
			graph: Arc::clone(&graph),
		});

		Ok(graph)
	}

	pub fn connection_cards(&self, entities: &[Entity]) -> Result<Vec<Card>> {
		Ok(self.connection_graph()?.cards(entities))
	}

	pub fn connection_relations(&self, entity: &Entity) -> Result<Vec<Section>> {
		Ok(self.connection_graph()?.relations(entity, &self.sort_keys))
	}

	pub fn connection_satellites(
		&self,
		entity: &Entity,
		page: usize,
		size: usize,
	) -> Result<SatellitePage> {
		Ok(self
			.connection_graph()?
			.satellite_page(entity, &self.sort_keys, page, size))
	}

	pub fn connection_origin_options(&self, kind: Kind) -> Result<Vec<Card>> {
		Ok(self
			.connection_graph()?
			.origin_options(kind, &self.sort_keys))
	}

	pub fn connection_summary(&self) -> Result<Summary> {
		Ok(self.connection_graph()?.summary())
	}

	pub fn connection_pending(&self, tab: Pending) -> Result<Vec<Card>> {
		Ok(self.connection_graph()?.pending(tab, &self.sort_keys))
	}
}
