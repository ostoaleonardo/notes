import { cardToEntity, columnsToEntities } from '@/shared/utils/connection-entity'

const toEntities = (cards) => cards.map(cardToEntity)

const toSatellites = (rows) => rows.map((row) => ({
    entity: cardToEntity(row.card),
    relation: row.relation ?? undefined
}))

const toSatellitePage = (found) => ({
    items: toSatellites(found.items),
    total: found.total,
    page: found.page
})

export const createConnectionQueries = (engine) => ({
    setContext: (repositoryId, rootName, files) => engine.connectionsSetContext(
        repositoryId,
        rootName,
        files.map((file) => file.id),
        files.map((file) => file.filename),
        files.map((file) => file.folder)
    ),

    cards: async (repositoryId, entities) => toEntities(await engine.connectionCards(
        repositoryId,
        entities.map((entity) => entity.type),
        entities.map((entity) => entity.id)
    )),

    relations: async (repositoryId, entity) => (
        await engine.connectionRelations(repositoryId, entity.type, entity.id)
    ).map((section) => ({ key: section.key, entities: toEntities(section.cards) })),

    satellites: async (repositoryId, entity, page, size) => toSatellitePage(
        await engine.connectionSatellites(repositoryId, entity.type, entity.id, page, size)
    ),

    originOptions: async (repositoryId, type) => columnsToEntities(
        await engine.connectionOriginOptions(repositoryId, type)
    ),

    summary: (repositoryId) => engine.connectionSummary(repositoryId),

    pending: async (repositoryId, tab) => columnsToEntities(
        await engine.connectionPending(repositoryId, tab)
    )
})
