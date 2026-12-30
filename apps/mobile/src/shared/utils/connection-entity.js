import { CONNECTION_TYPES, ROOT_ENTITY_ID } from '@/shared/constants/connections'

export const makeEntity = (type, id) => ({ type, id })

export const entityKey = (entity) => `${entity.type}:${entity.id}`

export const ROOT_ENTITY = makeEntity(CONNECTION_TYPES.ROOT, ROOT_ENTITY_ID)

export const cardToEntity = (card) => ({
    type: card.kind,
    id: card.id,
    title: card.title,
    captionKind: card.captionKind,
    caption: card.caption,
    count: card.count
})

export const columnsToEntities = (columns) => columns.ids.map((id, index) => ({
    type: columns.kinds[index],
    id,
    title: columns.titles[index],
    captionKind: columns.captionKinds[index],
    caption: columns.captions[index],
    count: columns.counts[index]
}))

export const resolveTrail = (trail, found) => {
    const length = trail.findIndex((entity, index) => entityKey(entity) !== (found[index] && entityKey(found[index])))
    const valid = length < 0 ? trail.length : length

    return valid ? found.slice(0, valid) : trail.slice(0, 1)
}
