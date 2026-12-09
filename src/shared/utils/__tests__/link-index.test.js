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

const refs = (...notes) => ({
    folderPaths: notes.map(() => ''),
    filenames: notes.map((note) => note.filename)
})

const build = ({ covered = () => true, linking = [], mentions = refs() } = {}) => {
    const mentionCandidates = jest.fn(async () => mentions)
    const findBacklinkPaths = jest.fn(async () => linking.map((note) => note.path))
    const index = createLinkIndex({
        coverage: { isCovered: covered },
        mentionCandidates,
        findBacklinkPaths
    })

    return { index, mentionCandidates, findBacklinkPaths }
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

describe('select the candidate pool for mentions', () => {
    const FILLER = Array.from({ length: 1000 }, (_, index) => buildNote(`filler${index}`, 'nothing'))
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
