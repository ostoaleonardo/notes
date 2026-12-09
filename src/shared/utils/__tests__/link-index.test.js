import { createLinkIndex } from '../link-index'

jest.mock('repository-engine', () => ({ __esModule: true, default: {} }))

const buildNote = (name, body = '', updatedAt = 1) => ({
    path: `${name}.md`,
    filename: `${name}.md`,
    folderPath: '',
    title: name,
    note: body,
    updatedAt
})

const build = ({ covered = () => true, linking = [], mentioning = [] } = {}) => {
    const findBacklinkPaths = jest.fn(async () => linking.map((note) => note.path))
    const findMentionPaths = jest.fn(async () => mentioning.map((note) => note.path))
    const linkMentions = jest.fn()
    const index = createLinkIndex({
        coverage: { isCovered: covered },
        findBacklinkPaths,
        findMentionPaths,
        linkMentions
    })

    return { index, findBacklinkPaths, findMentionPaths, linkMentions }
}

describe('find backlinks through the native index', () => {
    const target = buildNote('Target')
    const linker = buildNote('Linker')
    const other = buildNote('Other')

    test('returns the notes the core reports as linking', async () => {
        const { index } = build({ linking: [linker] })

        const found = await index.findBacklinks(target, [target, linker, other], 'repo')

        expect(found).toEqual([linker])
    })

    test('keeps the order of the notes in memory', async () => {
        const { index } = build({ linking: [other, linker] })

        const found = await index.findBacklinks(target, [target, linker, other], 'repo')

        expect(found).toEqual([linker, other])
    })

    test('sends the target state and no covered note', async () => {
        const { index, findBacklinkPaths } = build()

        await index.findBacklinks(target, [target, linker, other], 'repo')

        expect(findBacklinkPaths).toHaveBeenCalledWith('repo', [target], target.path)
    })

    test('sends the notes the index has not covered yet', async () => {
        const { index, findBacklinkPaths } = build({ covered: (note) => note !== other })

        await index.findBacklinks(target, [target, linker, other], 'repo')

        expect(findBacklinkPaths).toHaveBeenCalledWith('repo', [target, other], target.path)
    })

    test('lets the index name a target that has no title in memory', async () => {
        const { index, findBacklinkPaths } = build()

        await index.findBacklinks({ path: 'missing.md' }, [linker], 'repo')

        expect(findBacklinkPaths).toHaveBeenCalledWith('repo', [], 'missing.md')
    })
})

describe('find unlinked mentions through the native index', () => {
    const target = buildNote('Target')
    const mentioner = buildNote('Mentioner')
    const other = buildNote('Other')

    test('returns the notes the core reports as mentioning', async () => {
        const { index } = build({ mentioning: [other] })

        const found = await index.findMentions(target, [target, mentioner, other], 'repo')

        expect(found).toEqual([other])
    })

    test('sends the same overlay as the backlinks query', async () => {
        const { index, findMentionPaths } = build({ covered: (note) => note !== other })

        await index.findMentions(target, [target, mentioner, other], 'repo')

        expect(findMentionPaths).toHaveBeenCalledWith('repo', [target, other], target.path)
    })
})

describe('link mentions through the core', () => {
    test('returns the text the core produces', async () => {
        const { index, linkMentions } = build()
        linkMentions.mockResolvedValue('see [[Target]]')

        const text = await index.linkMentions('see Target', buildNote('Target'))

        expect(text).toBe('see [[Target]]')
    })
})
