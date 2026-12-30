import { ROOT_ENTITY, cardToEntity, columnsToEntities, entityKey, resolveTrail } from '../connection-entity'
import { CONNECTION_TYPES } from '@/shared/constants/connections'

const card = (kind, id, title = id) => ({
    kind,
    id,
    title,
    captionKind: 'notes',
    caption: '',
    count: 2
})

const entity = (kind, id) => ({ type: kind, id })

describe('card to entity', () => {
    test('exposes the kind as type and keeps the display fields', () => {
        expect(cardToEntity(card('folder', 'Projects', 'Projects'))).toEqual({
            type: 'folder',
            id: 'Projects',
            title: 'Projects',
            captionKind: 'notes',
            caption: '',
            count: 2
        })
    })
})

describe('columns to entities', () => {
    test('rebuilds one entity per row of the native columns', () => {
        const found = columnsToEntities({
            kinds: ['note', 'tag'],
            ids: ['a.md', 'work'],
            titles: ['A', 'work'],
            captionKinds: ['text', 'notes'],
            captions: ['Repository', ''],
            counts: [0, 3]
        })

        expect(found).toEqual([
            { type: 'note', id: 'a.md', title: 'A', captionKind: 'text', caption: 'Repository', count: 0 },
            { type: 'tag', id: 'work', title: 'work', captionKind: 'notes', caption: '', count: 3 }
        ])
    })
})

describe('entity key', () => {
    test('joins the type and the id', () => {
        expect(entityKey(entity('note', 'a.md'))).toBe('note:a.md')
    })
})

describe('resolve trail', () => {
    const trail = [ROOT_ENTITY, entity('folder', 'Projects'), entity('note', 'p/Beta.md')]

    test('returns every entity when all of them still exist', () => {
        const found = trail.map((item) => cardToEntity(card(item.type, item.id)))

        expect(resolveTrail(trail, found).map(entityKey)).toEqual(trail.map(entityKey))
    })

    test('cuts the trail at the first entity that no longer exists', () => {
        const found = [cardToEntity(card('root', 'root')), cardToEntity(card('note', 'p/Beta.md'))]

        expect(resolveTrail(trail, found).map(entityKey)).toEqual([entityKey(ROOT_ENTITY)])
    })

    test('keeps the first entity when nothing was found', () => {
        expect(resolveTrail(trail, [])).toEqual([ROOT_ENTITY])
    })

    test('uses the root type constant', () => {
        expect(ROOT_ENTITY.type).toBe(CONNECTION_TYPES.ROOT)
    })
})
