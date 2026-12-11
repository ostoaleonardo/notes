import { createConnectionQueries } from '../connection-queries'

const card = (kind, id) => ({
    kind,
    id,
    title: id,
    captionKind: 'text',
    caption: 'Repository',
    count: 0
})

const columns = (cards) => ({
    kinds: cards.map((item) => item.kind),
    ids: cards.map((item) => item.id),
    titles: cards.map((item) => item.title),
    captionKinds: cards.map((item) => item.captionKind),
    captions: cards.map((item) => item.caption),
    counts: cards.map((item) => item.count)
})

const makeEngine = () => ({
    connectionsSetContext: jest.fn().mockResolvedValue(),
    connectionCards: jest.fn().mockResolvedValue([card('note', 'a.md')]),
    connectionRelations: jest.fn().mockResolvedValue([{ key: 'out', cards: [card('note', 'b.md')] }]),
    connectionSatellites: jest.fn().mockResolvedValue([
        { card: card('note', 'b.md'), relation: 'both' },
        { card: card('folder', 'p'), relation: null }
    ]),
    connectionOriginOptions: jest.fn().mockResolvedValue(columns([card('tag', 'work')])),
    connectionSummary: jest.fn().mockResolvedValue({ total: 1 }),
    connectionPending: jest.fn().mockResolvedValue(columns([card('missing', 'missing:ghost')]))
})

describe('set context', () => {
    test('sends the attachment files as parallel lists', async () => {
        const engine = makeEngine()
        const files = [
            { id: 'file:a', filename: 'a.png', folder: 'attachments' },
            { id: 'file:b', filename: 'b.pdf', folder: '' }
        ]

        await createConnectionQueries(engine).setContext('repo', 'Notes', files)

        expect(engine.connectionsSetContext).toHaveBeenCalledWith(
            'repo',
            'Notes',
            ['file:a', 'file:b'],
            ['a.png', 'b.pdf'],
            ['attachments', '']
        )
    })
})

describe('cards', () => {
    test('asks for the entities by kind and id and returns entities', async () => {
        const engine = makeEngine()
        const found = await createConnectionQueries(engine).cards('repo', [
            { type: 'note', id: 'a.md' }
        ])

        expect(engine.connectionCards).toHaveBeenCalledWith('repo', ['note'], ['a.md'])
        expect(found[0]).toMatchObject({ type: 'note', id: 'a.md', title: 'a.md' })
    })
})

describe('relations', () => {
    test('groups the entities of every section', async () => {
        const found = await createConnectionQueries(makeEngine()).relations('repo', {
            type: 'note',
            id: 'a.md'
        })

        expect(found).toEqual([
            { key: 'out', entities: [expect.objectContaining({ type: 'note', id: 'b.md' })] }
        ])
    })
})

describe('satellites', () => {
    test('keeps the relation only when the native side sends one', async () => {
        const found = await createConnectionQueries(makeEngine()).satellites('repo', {
            type: 'note',
            id: 'a.md'
        })

        expect(found.map((item) => item.relation)).toEqual(['both', undefined])
        expect(found[1].entity).toMatchObject({ type: 'folder', id: 'p' })
    })
})

describe('origin options, summary and pending', () => {
    test('map the native cards to entities', async () => {
        const queries = createConnectionQueries(makeEngine())

        expect((await queries.originOptions('repo', 'tag'))[0].type).toBe('tag')
        expect(await queries.summary('repo')).toEqual({ total: 1 })
        expect((await queries.pending('repo', 'unresolved'))[0].id).toBe('missing:ghost')
    })
})
