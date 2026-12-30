import { createLinkIndex } from '../link-index'

jest.mock('@notes/repository-engine', () => ({ __esModule: true, default: {} }))

const buildNote = (name, body = '', updatedAt = 1) => ({
    path: `${name}.md`,
    filename: `${name}.md`,
    folderPath: '',
    title: name,
    note: body,
    updatedAt
})

const build = ({
    covered = () => true,
    linking = [],
    mentioning = [],
    resolved = [],
    sources = [],
    plan = { renames: [], rewritten: null },
    renamedBodies = [],
    outgoing = []
} = {}) => {
    const findBacklinkPaths = jest.fn(async () => linking.map((note) => note.path))
    const findMentionPaths = jest.fn(async () => mentioning.map((note) => note.path))
    const resolveLinkTexts = jest.fn(async () => resolved)
    const loadEmbedSources = jest.fn(async () => sources)
    const collectEmbedSources = jest.fn(async () => sources)
    const linkMentions = jest.fn()
    const planHeadings = jest.fn(async () => plan)
    const renameHeadingBodies = jest.fn(async () => renamedBodies)
    const listOutgoing = jest.fn(async () => outgoing)
    const index = createLinkIndex({
        coverage: { isCovered: covered },
        findBacklinkPaths,
        findMentionPaths,
        resolveLinkTexts,
        loadEmbedSources,
        collectEmbedSources,
        linkMentions,
        planHeadings,
        renameHeadingBodies,
        listOutgoing
    })

    return {
        index,
        findBacklinkPaths,
        findMentionPaths,
        resolveLinkTexts,
        loadEmbedSources,
        collectEmbedSources,
        linkMentions,
        planHeadings,
        renameHeadingBodies,
        listOutgoing
    }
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

describe('resolve links through the core', () => {
    const target = buildNote('Target')
    const other = buildNote('Other')

    test('returns each text with the note the core resolved', async () => {
        const { index } = build({
            resolved: [
                { path: target.path, target: 'Target', anchor: 'Part' },
                { path: null, target: 'Nope', anchor: '' }
            ]
        })

        const links = await index.resolveLinks(['Target#Part', 'Nope'], [target, other], 'repo', 'x')

        expect(links.get('Target#Part')).toEqual({ note: target, target: 'Target', anchor: 'Part' })
        expect(links.get('Nope')).toEqual({ note: undefined, target: 'Nope', anchor: '' })
    })

    test('asks once per distinct text and sends only the uncovered notes', async () => {
        const { index, resolveLinkTexts } = build({
            covered: (note) => note !== other,
            resolved: [{ path: null, target: 'A', anchor: '' }]
        })

        await index.resolveLinks(['A', 'A'], [target, other], 'repo', 'self.md')

        expect(resolveLinkTexts).toHaveBeenCalledWith('repo', [other], 'self.md', ['A'])
    })

    test('does not call the core when there is nothing to resolve', async () => {
        const { index, resolveLinkTexts } = build()

        expect((await index.resolveLinks([], [target], 'repo', 'x')).size).toBe(0)
        expect(resolveLinkTexts).not.toHaveBeenCalled()
    })
})

describe('embed sources through the core', () => {
    const source = { target: 'Alpha', path: 'Alpha.md', title: 'Alpha', anchor: '', text: 'body' }

    test('answers each distinct text with its source or null', async () => {
        const { index, loadEmbedSources } = build({ sources: [source, null] })

        const found = await index.embedSources(['Alpha', 'Ghost', 'Alpha'], [], 'repo', 'Self.md')

        expect(loadEmbedSources).toHaveBeenCalledWith('repo', [], 'Self.md', ['Alpha', 'Ghost'])
        expect([...found]).toEqual([['Alpha', source], ['Ghost', null]])
    })

    test('does not call the core when there are no texts', async () => {
        const { index, loadEmbedSources } = build()

        expect((await index.embedSources([], [], 'repo', 'Self.md')).size).toBe(0)
        expect(loadEmbedSources).not.toHaveBeenCalled()
    })

    test('collects the sources of a text keyed by their target and sends only uncovered notes', async () => {
        const notes = [buildNote('a'), buildNote('b')]
        const { index, collectEmbedSources } = build({
            covered: (note) => note.path === 'a.md',
            sources: [source]
        })

        const found = await index.collectEmbeds('![[Alpha]]', notes, 'repo', 'Self.md')

        expect(collectEmbedSources).toHaveBeenCalledWith('repo', [notes[1]], 'Self.md', '![[Alpha]]')
        expect(found.get('Alpha')).toBe(source)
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

describe('heading renames through the core', () => {
    const renames = [{ from: 'Old', to: 'New' }]

    test('plans the renames of a saved note sending only uncovered notes', async () => {
        const notes = [buildNote('a'), buildNote('b')]
        const plan = { renames, rewritten: '## New' }
        const { index, planHeadings } = build({ covered: (note) => note.path === 'a.md', plan })

        const found = await index.planHeadingRenames({
            previous: '## Old',
            next: '## New',
            path: 'self.md',
            notes,
            repositoryId: 'repo'
        })

        expect(planHeadings).toHaveBeenCalledWith('repo', [notes[1]], '## Old', '## New', 'self.md')
        expect(found).toBe(plan)
    })

    test('rewrites the bodies with the paths they belong to', async () => {
        const notes = [buildNote('a')]
        const { index, renameHeadingBodies } = build({ renamedBodies: ['[[T#New]]'] })

        const found = await index.renameHeadingLinks({
            targetPath: 'T.md',
            renames,
            bodies: ['[[T#Old]]'],
            paths: ['a.md'],
            notes,
            repositoryId: 'repo'
        })

        expect(renameHeadingBodies).toHaveBeenCalledWith('repo', [], 'T.md', renames, ['[[T#Old]]'], ['a.md'])
        expect(found).toEqual(['[[T#New]]'])
    })

    test('skips the core when there are no bodies to rewrite', async () => {
        const { index, renameHeadingBodies } = build()

        const found = await index.renameHeadingLinks({
            targetPath: 'T.md',
            renames,
            bodies: [],
            paths: [],
            notes: [],
            repositoryId: 'repo'
        })

        expect(found).toEqual([])
        expect(renameHeadingBodies).not.toHaveBeenCalled()
    })
})

describe('outgoing links through the core', () => {
    test('lists the links of a text sending only uncovered notes', async () => {
        const notes = [buildNote('a'), buildNote('b')]
        const outgoing = [{ key: 'b.md', path: 'b.md', title: 'b' }]
        const { index, listOutgoing } = build({ covered: (note) => note.path === 'a.md', outgoing })

        const found = await index.findOutgoingLinks({
            content: '[[b]]',
            selfPath: 'a.md',
            notes,
            repositoryId: 'repo'
        })

        expect(listOutgoing).toHaveBeenCalledWith('repo', [notes[1]], '[[b]]', 'a.md')
        expect(found).toBe(outgoing)
    })
})
