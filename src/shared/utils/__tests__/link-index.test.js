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

const FILLER = Array.from({ length: 1000 }, (_, index) => buildNote(`filler${index}`, 'nothing'))
const FOLDER_PATH_BY_NOTE = new Map()

const refs = (...notes) => ({
    folderPaths: notes.map(() => ''),
    filenames: notes.map((note) => note.filename)
})

const linkingTargets = ({ candidates, bodies }) => candidates
    .filter((note) => (bodies?.get(note.path) ?? note.note).includes('[[Target]]'))
    .map((note) => note.path)

const build = ({
    covered = () => true,
    backlinks = refs(),
    mentions = refs(),
    loadBodies
} = {}) => {
    const backlinkCandidates = jest.fn(async () => backlinks)
    const mentionCandidates = jest.fn(async () => mentions)
    const verifyBacklinks = jest.fn(async (request) => linkingTargets(request))
    const index = createLinkIndex({
        coverage: { isCovered: covered },
        backlinkCandidates,
        mentionCandidates,
        verifyBacklinks,
        loadBodies
    })

    return { index, backlinkCandidates, mentionCandidates, verifyBacklinks }
}

describe('find backlinks through the index', () => {
    const target = buildNote('Target')
    const linker = buildNote('Linker', 'see [[Target]]')
    const hidden = buildNote('Hidden', 'see [[Target]]')

    test('verifies only the notes returned by the index', async () => {
        const { index, backlinkCandidates } = build({ backlinks: refs(linker) })
        const notes = [target, linker, hidden, ...FILLER]

        const found = await index.findBacklinks(target, notes, FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([linker])
        expect(backlinkCandidates).toHaveBeenCalledWith('repo', ['Target'], target.path)
    })

    test('always checks notes that the index has not covered yet', async () => {
        const { index } = build({ covered: (note) => note !== hidden, backlinks: refs() })
        const notes = [target, linker, hidden, ...FILLER]

        const found = await index.findBacklinks(target, notes, FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([hidden])
    })

    test('keeps only the candidates the core confirms', async () => {
        const decoy = buildNote('Decoy', 'see [[Other]]')
        const { index, verifyBacklinks } = build({ backlinks: refs(decoy, linker) })
        const notes = [target, decoy, linker, ...FILLER]

        const found = await index.findBacklinks(target, notes, FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([linker])
        expect(verifyBacklinks).toHaveBeenCalledWith(expect.objectContaining({
            target,
            notes,
            candidates: [decoy, linker]
        }))
    })

    test('scans every note when the collection is small', async () => {
        const { index, backlinkCandidates } = build()

        const found = await index.findBacklinks(target, [target, linker], FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([linker])
        expect(backlinkCandidates).not.toHaveBeenCalled()
    })

    test('scans every note when too many notes are not covered', async () => {
        const { index, backlinkCandidates } = build({ covered: () => false })

        const found = await index.findBacklinks(target, [target, linker, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([linker])
        expect(backlinkCandidates).not.toHaveBeenCalled()
    })

    test('falls back to a full scan when the index query fails', async () => {
        const { index, backlinkCandidates } = build()
        backlinkCandidates.mockRejectedValue(new Error('index unavailable'))

        const found = await index.findBacklinks(target, [target, linker, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')

        expect(found).toEqual([linker])
    })

    test('passes the aliases of the target to the index', async () => {
        const aliased = { ...buildNote('Real'), properties: { aliases: ['Nick'] } }
        const { index, backlinkCandidates } = build()

        await index.findBacklinks(aliased, [aliased, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')

        expect(backlinkCandidates).toHaveBeenCalledWith('repo', ['Real', 'Nick'], aliased.path)
    })

    test('scans every note when the target has no known names', async () => {
        const { index, backlinkCandidates } = build()

        await index.findBacklinks({ path: 'missing' }, [target, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')

        expect(backlinkCandidates).not.toHaveBeenCalled()
    })
})

describe('find backlinks for notes without a body in memory', () => {
    const target = buildNote('Target')
    const linker = { ...buildNote('Linker'), note: undefined }

    test('loads the body of the candidates and verifies their links', async () => {
        const loadBodies = jest.fn(async () => new Map([[linker.path, 'see [[Target]]']]))
        const { index } = build({ backlinks: refs(linker), loadBodies })

        const found = await index.findBacklinks(target, [target, linker, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')

        expect(loadBodies).toHaveBeenCalledWith([linker])
        expect(found).toEqual([linker])
    })

    test('does not count a candidate whose loaded body has no link', async () => {
        const loadBodies = async () => new Map([[linker.path, 'nothing here']])
        const { index } = build({ backlinks: refs(linker), loadBodies })

        expect(await index.findBacklinks(target, [target, linker, ...FILLER], FOLDER_PATH_BY_NOTE, 'repo')).toEqual([])
    })
})

describe('select the candidate pool for mentions', () => {
    const notes = [buildNote('A'), buildNote('B'), ...FILLER]

    test('returns the paths from the index plus the uncovered notes', async () => {
        const { index } = build({ covered: (note) => note !== notes[1] })

        const pool = await index.selectPool(notes, async () => refs(notes[0]))

        expect([...pool]).toEqual([notes[1].path, notes[0].path])
    })

    test('returns null when the index asks for a full scan', async () => {
        const { index } = build()

        expect(await index.selectPool(notes, async () => null)).toBeNull()
    })
})
