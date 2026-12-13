use crate::Engine;
use crate::constants::{
	CAPTION_MISSING, CAPTION_NOTES, CAPTION_TEXT, ERROR_UNKNOWN_ENTITY_KIND,
	ERROR_UNKNOWN_PENDING_TAB, RELATION_BOTH, RELATION_IN, RELATION_OUT,
};
use crate::records::EngineError;
use engine::connections::{
	AttachmentFile, Caption, Card, Entity, Kind, Pending, Relation, Satellite, Section, Summary,
};

#[derive(uniffi::Record)]
pub struct ConnectionEntity {
	pub kind: String,
	pub id: String,
}

#[derive(uniffi::Record)]
pub struct ConnectionFile {
	pub id: String,
	pub filename: String,
	pub folder: String,
}

#[derive(uniffi::Record)]
pub struct ConnectionCard {
	pub kind: String,
	pub id: String,
	pub title: String,
	pub caption_kind: String,
	pub caption: String,
	pub count: u32,
}

#[derive(uniffi::Record)]
pub struct ConnectionSection {
	pub key: String,
	pub cards: Vec<ConnectionCard>,
}

#[derive(uniffi::Record)]
pub struct ConnectionSatellite {
	pub card: ConnectionCard,
	pub relation: Option<String>,
}

#[derive(uniffi::Record)]
pub struct ConnectionSatellitePage {
	pub items: Vec<ConnectionSatellite>,
	pub total: u32,
	pub page: u32,
}

#[derive(uniffi::Record)]
pub struct ConnectionSummary {
	pub total: u32,
	pub connected: u32,
	pub percent: u32,
	pub broken_notes: u32,
	pub orphans: u32,
	pub unresolved: u32,
}

fn kind_of(value: &str) -> Result<Kind, EngineError> {
	Kind::parse(value).ok_or_else(|| EngineError::InvalidQuery {
		reason: format!("{ERROR_UNKNOWN_ENTITY_KIND}{value}"),
	})
}

fn entity_of(record: &ConnectionEntity) -> Result<Entity, EngineError> {
	Ok(Entity::new(kind_of(&record.kind)?, record.id.clone()))
}

impl From<Card> for ConnectionCard {
	fn from(card: Card) -> Self {
		let (caption_kind, caption, count) = match card.caption {
			Caption::Text(text) => (CAPTION_TEXT, text, 0),
			Caption::Missing => (CAPTION_MISSING, String::new(), 0),
			Caption::Notes(count) => (CAPTION_NOTES, String::new(), count),
		};

		Self {
			kind: card.entity.kind.as_str().to_string(),
			id: card.entity.id,
			title: card.title,
			caption_kind: caption_kind.to_string(),
			caption,
			count,
		}
	}
}

impl From<Section> for ConnectionSection {
	fn from(section: Section) -> Self {
		Self {
			key: section.key.to_string(),
			cards: section.cards.into_iter().map(Into::into).collect(),
		}
	}
}

impl From<Satellite> for ConnectionSatellite {
	fn from(satellite: Satellite) -> Self {
		Self {
			card: satellite.card.into(),
			relation: satellite.relation.map(|relation| {
				match relation {
					Relation::Out => RELATION_OUT,
					Relation::In => RELATION_IN,
					Relation::Both => RELATION_BOTH,
				}
				.to_string()
			}),
		}
	}
}

impl From<Summary> for ConnectionSummary {
	fn from(summary: Summary) -> Self {
		Self {
			total: summary.total,
			connected: summary.connected,
			percent: summary.percent,
			broken_notes: summary.broken_notes,
			orphans: summary.orphans,
			unresolved: summary.unresolved,
		}
	}
}

#[uniffi::export]
impl Engine {
	pub fn connections_set_context(&self, root_name: String, files: Vec<ConnectionFile>) -> u64 {
		let files = files
			.into_iter()
			.map(|file| AttachmentFile {
				id: file.id,
				filename: file.filename,
				folder: file.folder,
			})
			.collect();

		self.inner.connections_set_context(&root_name, files)
	}

	pub fn connection_cards(
		&self,
		entities: Vec<ConnectionEntity>,
	) -> Result<Vec<ConnectionCard>, EngineError> {
		let entities: Vec<Entity> = entities
			.iter()
			.filter_map(|record| entity_of(record).ok())
			.collect();

		Ok(self
			.inner
			.connection_cards(&entities)?
			.into_iter()
			.map(Into::into)
			.collect())
	}

	pub fn connection_relations(
		&self,
		entity: ConnectionEntity,
	) -> Result<Vec<ConnectionSection>, EngineError> {
		Ok(self
			.inner
			.connection_relations(&entity_of(&entity)?)?
			.into_iter()
			.map(Into::into)
			.collect())
	}

	pub fn connection_satellites(
		&self,
		entity: ConnectionEntity,
		page: u32,
		size: u32,
	) -> Result<ConnectionSatellitePage, EngineError> {
		let found =
			self.inner
				.connection_satellites(&entity_of(&entity)?, page as usize, size as usize)?;

		Ok(ConnectionSatellitePage {
			items: found.items.into_iter().map(Into::into).collect(),
			total: u32::try_from(found.total).unwrap_or(u32::MAX),
			page: u32::try_from(found.page).unwrap_or(u32::MAX),
		})
	}

	pub fn connection_origin_options(
		&self,
		kind: String,
	) -> Result<Vec<ConnectionCard>, EngineError> {
		Ok(self
			.inner
			.connection_origin_options(kind_of(&kind)?)?
			.into_iter()
			.map(Into::into)
			.collect())
	}

	pub fn connection_summary(&self) -> Result<ConnectionSummary, EngineError> {
		Ok(self.inner.connection_summary()?.into())
	}

	pub fn connection_pending(&self, tab: String) -> Result<Vec<ConnectionCard>, EngineError> {
		let tab = Pending::parse(&tab).ok_or_else(|| EngineError::InvalidQuery {
			reason: format!("{ERROR_UNKNOWN_PENDING_TAB}{tab}"),
		})?;

		Ok(self
			.inner
			.connection_pending(tab)?
			.into_iter()
			.map(Into::into)
			.collect())
	}
}
