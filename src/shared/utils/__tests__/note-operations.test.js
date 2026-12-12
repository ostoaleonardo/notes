import {
    createNote,
    persistNoteMove,
    persistNoteUpdate,
    planMovedNoteLinks,
    planNoteUpdate,
    planWikiLinkRename,
    withOptimisticUpdate,
    writeChangedNotes
} from '../note-operations'
import { noteBodies } from '../note-body'

const REPO_URI = 'file:///repo'
const FOLDERS = [{ repositoryId: 'repo-1', path: '' }]

const LOCATION = { repositoryId: 'repo-1' }

const createFakeStorage = (initialFiles = {}) => {
    const files = new Map(Object.entries(initialFiles))
    const calls = { versions: [] }

    return {
        files,
        calls,
        fileExists: jest.fn((_repositoryId, _folderPath, name) => files.has(name)),
        scanMarkdownFiles: jest.fn(() => [...files.keys()].map((name) => ({ name }))),
        noteModified: jest.fn(async (_repositoryId, _folderPath, filename) => (
            files.has(filename) ? 20 : null
        )),
        readNotes: jest.fn(async (_repositoryId, paths) => paths.map((path) => files.get(path) ?? null)),
        writeNoteFile: (_repositoryId, _folderPath, filename, content) => {
            files.set(filename, content)
            return { creationTime: 10, lastModified: 20 }
        },
        saveNoteFile: async ({ filename, content }) => {
            files.set(filename, content)
            return { updatedAt: 20 }
        },
        saveRenamedNoteFile: async ({ from, to, content }) => {
            files.delete(from)
            files.set(to, content)
            calls.versions.push([from, to])
            return { updatedAt: 20 }
        }
    }
}

const createNoteDraft = (overrides = {}) => ({
    title: 'Groceries',
    note: 'milk',
    tags: [],
    folderPath: '',
    ...overrides
})

describe('create note', () => {
    const createStorage = (overrides = {}) => ({
        createNoteFile: jest.fn(async ({ title, folderPath }) => ({
            filename: `${title}.md`,
            path: folderPath ? `${folderPath}/${title}.md` : `${title}.md`,
            updatedAt: 20
        })),
        ...overrides
    })

    test('returns the record with the location and times chosen by the core', async () => {
        const storage = createStorage()

        const { record, result } = await createNote(
            { note: createNoteDraft(), folderPath: '', location: LOCATION },
            storage
        )

        expect(result).toEqual({
            path: 'Groceries.md',
            filename: 'Groceries.md',
            createdAt: 20,
            updatedAt: 20
        })
        expect(record.path).toBe('Groceries.md')
    })

    test('sends the note split into its parts', async () => {
        const storage = createStorage()
        const note = createNoteDraft({ tags: ['work'], properties: { year: 2024 } })

        await createNote({ note, folderPath: 'Work', location: LOCATION }, storage)

        expect(storage.createNoteFile).toHaveBeenCalledWith({
            repositoryId: 'repo-1',
            folderPath: 'Work',
            title: 'Groceries',
            parts: {
                body: 'milk',
                tags: ['work'],
                propertiesJson: '{"year":2024}',
                rawFrontmatter: null,
                invalidFrontmatter: null
            }
        })
    })

    test('keeps the record in memory only when there is no folder uri', async () => {
        const storage = createStorage()

        const { record, result } = await createNote(
            { note: createNoteDraft(), folderPath: '', location: null },
            storage
        )

        expect(result).toEqual({ path: '', filename: '' })
        expect(record.filename).toBe('')
        expect(storage.createNoteFile).not.toHaveBeenCalled()
    })
})

describe('plan note update', () => {
    const previous = {
        ...createNoteDraft(),
        path: 'Work/Groceries.md',
        filename: 'Groceries.md',
        folderPath: 'Work'
    }

    const planWith = (plan) => ({ planNoteUpdateFile: jest.fn(async () => plan) })

    test('asks the core with the previous and the new title', async () => {
        const storage = planWith({
            status: 'planned',
            filename: 'Groceries.md',
            path: 'Work/Groceries.md',
            renamed: false,
            modified: 20
        })

        await planNoteUpdate(
            { note: { ...previous, title: 'Shopping' }, previous, location: LOCATION },
            storage
        )

        expect(storage.planNoteUpdateFile).toHaveBeenCalledWith({
            repositoryId: 'repo-1',
            folderPath: 'Work',
            previousFilename: 'Groceries.md',
            previousTitle: 'Groceries',
            title: 'Shopping'
        })
    })

    test('returns the plan with the path chosen by the core', async () => {
        const storage = planWith({
            status: 'planned',
            filename: 'Shopping.md',
            path: 'Work/Shopping.md',
            renamed: true,
            modified: 20
        })

        const plan = await planNoteUpdate(
            { note: { ...previous, title: 'Shopping' }, previous, location: LOCATION },
            storage
        )

        expect(plan).toEqual({
            filename: 'Shopping.md',
            path: 'Work/Shopping.md',
            renamed: true,
            modified: 20
        })
    })

    test('throws a duplicate title error when another note owns the title', async () => {
        const storage = planWith({ status: 'duplicateTitle' })

        await expect(planNoteUpdate(
            { note: { ...previous, title: 'Shopping' }, previous, location: LOCATION },
            storage
        )).rejects.toMatchObject({ code: 'DUPLICATE_TITLE' })
    })
})

describe('persist note update', () => {
    const previous = {
        ...createNoteDraft({ note: 'old' }),
        path: 'Groceries.md',
        filename: 'Groceries.md',
        createdAt: 5,
        updatedAt: 20
    }
    const plan = { filename: 'Groceries.md', path: 'Groceries.md', renamed: false, modified: 20 }

    const storageReturning = (result) => ({
        updateNoteFile: jest.fn(async () => ({ updatedAt: 30, merged: null, keptVersionFailed: false, ...result }))
    })

    const persist = (storage, note = { ...previous, note: 'new' }, opened = previous, limits) => (
        persistNoteUpdate({ note, previous: opened, plan, folders: FOLDERS, limits }, storage)
    )

    test('returns the new time, the creation time and no merge', async () => {
        const times = await persist(storageReturning({}))

        expect(times).toEqual({ updatedAt: 30, createdAt: 5, merged: null })
    })

    test('sends the draft, the original and the known modified time', async () => {
        const storage = storageReturning({})

        await persist(storage)

        expect(storage.updateNoteFile).toHaveBeenCalledWith({
            repositoryId: 'repo-1',
            request: expect.objectContaining({
                folderPath: '',
                previousFilename: 'Groceries.md',
                previousTitle: 'Groceries',
                knownModified: 20,
                plan,
                draft: expect.objectContaining({ body: 'new' }),
                original: expect.objectContaining({ body: 'old' }),
                hasBase: true
            })
        })
    })

    test('sends the history limits chosen in the settings', async () => {
        const storage = storageReturning({})

        await persist(storage, undefined, undefined, { maxVersions: 25, maxAgeMs: 604800000 })

        const { request } = storage.updateNoteFile.mock.calls[0][0]

        expect([request.maxVersions, request.maxAgeMs]).toEqual([25, 604800000])
    })

    test('leaves the limits to the core when there are no settings', async () => {
        const storage = storageReturning({})

        await persist(storage)

        const { request } = storage.updateNoteFile.mock.calls[0][0]

        expect([request.maxVersions, request.maxAgeMs]).toEqual([null, null])
    })

    test('sends no base when the note was opened without a body', async () => {
        const opened = { ...previous, path: 'Bare.md', note: undefined }
        const storage = storageReturning({})

        await persist(storage, { ...opened, note: 'new' }, opened)

        expect(storage.updateNoteFile.mock.calls[0][0].request.hasBase).toBe(false)
    })

    test('uses the pinned body of a note opened without one as the base', async () => {
        const opened = { ...previous, path: 'Pinned.md', note: undefined }
        noteBodies.pin(opened, 'pinned body')
        const storage = storageReturning({})

        await persist(storage, { ...opened, note: 'new' }, opened)

        const { request } = storage.updateNoteFile.mock.calls[0][0]

        expect(request.hasBase).toBe(true)
        expect(request.original.body).toBe('pinned body')
    })

    test('returns the merged note in the shape of a draft', async () => {
        const storage = storageReturning({
            merged: {
                body: 'merged',
                tags: ['a'],
                propertiesJson: '{"k":1}',
                rawFrontmatter: 'raw',
                invalidFrontmatter: null
            }
        })

        const { merged } = await persist(storage)

        expect(merged).toEqual({
            note: 'merged',
            tags: ['a'],
            properties: { k: 1 },
            rawFrontmatter: 'raw',
            invalidFrontmatter: null
        })
    })

    test('warns when the external text could not be kept in the history', async () => {
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => { })

        await persist(storageReturning({ keptVersionFailed: true }))

        expect(warn).toHaveBeenCalledTimes(1)
        warn.mockRestore()
    })
})

describe('plan wiki link rename', () => {
    const buildNote = (title, note) => ({
        title,
        note,
        filename: `${title}.md`,
        path: `${title}.md`,
        folderPath: ''
    })

    const target = buildNote('Old', 'self [[Old]]')
    const linker = buildNote('Linker', 'see [[Old]]')
    const other = buildNote('Other', 'nothing')

    test('rewrites links only in notes that reference the target', async () => {
        const { changedNotes } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, linker, other],
            folderPathByNote: new Map()
        })

        expect(changedNotes.map((note) => note.path)).toEqual([linker.path])
        expect(changedNotes[0].note).toBe('see [[New]]')
    })

    test('rewrites the current content of notes edited after the snapshot', async () => {
        const edited = { ...linker, note: 'edited [[Old]] again' }

        const { changedNotes } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, linker],
            folderPathByNote: new Map(),
            currentNotes: [target, edited]
        })

        expect(changedNotes[0].note).toBe('edited [[New]] again')
    })

    test('rewrites the loaded body of a note that has none in memory', async () => {
        const bodyless = { ...linker, note: undefined }
        const bodies = new Map([[linker.path, 'see [[Old]]']])

        const { changedNotes } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, bodyless],
            folderPathByNote: new Map(),
            bodies
        })

        expect(changedNotes.map((note) => note.path)).toEqual([linker.path])
        expect(changedNotes[0].note).toBe('see [[New]]')
    })

    test('only rewrites the notes whose bodies were loaded as linking candidates', async () => {
        const resident = { ...other, note: 'see [[Old]] too' }
        const bodies = new Map([[linker.path, 'see [[Old]]']])
        const rewriteBodies = jest.fn(async (texts) => texts.map((content) => content.replace('[[Old]]', '[[New]]')))

        const { changedNotes } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, linker, resident],
            folderPathByNote: new Map(),
            rewriteBodies,
            bodies
        })

        expect(rewriteBodies).toHaveBeenCalledWith(['see [[Old]]'], ['Linker.md'])
        expect(changedNotes.map((note) => note.path)).toEqual([linker.path])
    })

    test('the returned renamer skips the notes whose bodies were not loaded', async () => {
        const resident = { ...other, note: 'see [[Old]] too' }
        const bodies = new Map([[linker.path, 'see [[Old]]']])
        const rewriteBodies = jest.fn(async (texts) => texts)

        const { renameNote } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, linker, resident],
            folderPathByNote: new Map(),
            rewriteBodies,
            bodies
        })

        rewriteBodies.mockClear()

        expect(renameNote(resident)).toBe(resident)
        expect(rewriteBodies).not.toHaveBeenCalled()
    })

    test('leaves a note without a loaded body untouched', async () => {
        const bodyless = { ...other, note: undefined }

        const { changedNotes } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target, bodyless],
            folderPathByNote: new Map()
        })

        expect(changedNotes).toEqual([])
    })

    test('never rewrites the target note itself', async () => {
        const { renameNote } = await planWikiLinkRename({
            targetPath: target.path,
            newTitle: 'New',
            notes: [target],
            folderPathByNote: new Map()
        })

        expect(renameNote(target)).toBe(target)
    })
})

describe('write changed notes', () => {
    const stampsFor = (files) => files.map((file) => ({
        fileUri: `${REPO_URI}/${file.filename}`,
        updatedAt: 5
    }))

    test('writes each note into its own folder and skips unknown ones', async () => {
        const storage = createFakeStorage()
        const calls = []
        storage.saveNoteFiles = async ({ folderPath, files }) => {
            calls.push([folderPath, files.map((file) => file.filename)])
            return stampsFor(files)
        }

        await writeChangedNotes(
            [
                { folderPath: '', filename: 'A.md', note: 'a', tags: [] },
                { folderPath: 'missing', filename: 'B.md', note: 'b', tags: [] }
            ],
            FOLDERS,
            storage
        )

        expect(calls).toEqual([['', ['A.md']]])
    })

    test('saves every note of a folder with one call', async () => {
        const storage = createFakeStorage()
        const calls = []
        storage.saveNoteFiles = async ({ files }) => {
            calls.push(files.length)
            return stampsFor(files)
        }

        await writeChangedNotes(
            [
                { folderPath: '', filename: 'A.md', note: 'a', tags: [] },
                { folderPath: '', filename: 'B.md', note: 'b', tags: [] }
            ],
            FOLDERS,
            storage
        )

        expect(calls).toEqual([2])
    })

    test('passes the known modified time so outside edits are not overwritten', async () => {
        const storage = createFakeStorage()
        const expected = []
        storage.saveNoteFiles = async ({ files }) => {
            expected.push(...files.map((file) => file.expectedModified))
            return stampsFor(files)
        }

        await writeChangedNotes(
            [{ folderPath: '', filename: 'A.md', updatedAt: 7, note: 'a', tags: [] }],
            FOLDERS,
            storage
        )

        expect(expected).toEqual([7])
    })

    test('returns the new location and time of every saved note', async () => {
        const storage = createFakeStorage()
        storage.saveNoteFiles = async ({ files }) => stampsFor(files)

        const { failed, saved } = await writeChangedNotes(
            [{ path: 'p/A', folderPath: '', filename: 'A.md', note: 'a', tags: [] }],
            FOLDERS,
            storage
        )

        expect(failed).toEqual([])
        expect(saved.get('p/A')).toEqual({ fileUri: `${REPO_URI}/A.md`, updatedAt: 5 })
    })

    test('reports the notes whose file could not be saved and keeps the others', async () => {
        const storage = createFakeStorage()
        storage.saveNoteFiles = async ({ files }) => files.map((file, index) => (
            index === 0 ? null : { fileUri: `${REPO_URI}/${file.filename}`, updatedAt: 5 }
        ))

        const { failed, saved } = await writeChangedNotes(
            [
                { path: 'p/A', folderPath: '', filename: 'A.md', note: 'a', tags: [] },
                { path: 'p/B', folderPath: '', filename: 'B.md', note: 'b', tags: [] }
            ],
            FOLDERS,
            storage
        )

        expect(failed).toEqual(['p/A'])
        expect([...saved.keys()]).toEqual(['p/B'])
    })

    test('reports every note of the folder when the whole call fails', async () => {
        const storage = createFakeStorage()
        storage.saveNoteFiles = async () => { throw new Error('bridge down') }

        const { failed, saved } = await writeChangedNotes(
            [
                { path: 'p/A', folderPath: '', filename: 'A.md', note: 'a', tags: [] },
                { path: 'p/B', folderPath: '', filename: 'B.md', note: 'b', tags: [] }
            ],
            FOLDERS,
            storage
        )

        expect(failed).toEqual(['p/A', 'p/B'])
        expect(saved.size).toBe(0)
    })
})

describe('with optimistic update', () => {
    const createStateHolder = (initial) => {
        const holder = { value: initial }
        holder.set = (update) => { holder.value = update(holder.value) }
        return holder
    }

    test('applies the update and returns the persist result', async () => {
        const state = createStateHolder([1])

        const result = await withOptimisticUpdate(
            state.set,
            { apply: (prev) => [...prev, 2], rollback: (prev) => prev },
            async () => 'done'
        )

        expect(result).toBe('done')
        expect(state.value).toEqual([1, 2])
    })

    test('rolls back and rethrows when persisting fails', async () => {
        const state = createStateHolder([1])

        await expect(withOptimisticUpdate(
            state.set,
            { apply: (prev) => [...prev, 2], rollback: () => [1] },
            async () => { throw new Error('boom') }
        )).rejects.toThrow('boom')

        expect(state.value).toEqual([1])
    })
})

describe('persist note move', () => {
    const MOVE_FOLDERS = [
        { repositoryId: 'root', path: '' },
        { repositoryId: 'root', path: 'Child' }
    ]

    const createMoveStorage = (status = 'moved') => ({
        moveNote: jest.fn(async () => ({
            status,
            updatedAt: 99
        }))
    })

    const NOTE = { path: 'Idea.md', filename: 'Idea.md', title: 'Idea', folderPath: '' }

    const move = (storage, destinationPath = 'Child') => persistNoteMove(
        { note: NOTE, destinationPath, folders: MOVE_FOLDERS },
        storage
    )

    test('moves the file and its version history to the destination folder natively', async () => {
        const storage = createMoveStorage()

        await move(storage)

        expect(storage.moveNote).toHaveBeenCalledWith({
            repositoryId: 'root',
            filename: 'Idea.md',
            fromPath: '',
            toPath: 'Child'
        })
    })

    test('returns the new location of the note', async () => {
        expect(await move(createMoveStorage())).toEqual({
            folderPath: 'Child',
            filename: 'Idea.md',
            path: 'Child/Idea.md',
            updatedAt: 99
        })
    })

    test('throws a duplicate-title error when the destination has the same filename', async () => {
        await expect(move(createMoveStorage('targetExists')))
            .rejects.toMatchObject({ code: 'DUPLICATE_TITLE' })
    })

    test('throws when the note no longer exists', async () => {
        await expect(move(createMoveStorage('sourceMissing'))).rejects.toThrow()
    })

    test('refuses to move a note to an unknown folder', async () => {
        const storage = createMoveStorage()

        await expect(move(storage, 'Missing')).rejects.toThrow()
        expect(storage.moveNote).not.toHaveBeenCalled()
    })
})

describe('plan moved note links', () => {
    const FOLDERS_WITH_FOLDER = [
        { id: 'root', repositoryId: '/root', name: 'Root' },
        { id: 'root/Child', uri: '/root/Child', name: 'Child', parentId: 'root' }
    ]

    const moved = { path: 'Idea.md', title: 'Idea', folderPath: '', note: '' }
    const twin = { path: 'Child/Idea.md', title: 'Idea', folderPath: 'Child', note: '' }
    const linker = { path: 'Index.md', title: 'Index', folderPath: '', note: 'See [[Idea]]' }
    const NOTES = [moved, twin, linker]
    const FOLDER_PATH_BY_NOTE = new Map([['Idea.md', ''], ['Child/Idea.md', 'Child'], ['Index.md', '']])

    test('qualifies links with the new folder when the title exists elsewhere', async () => {
        const plan = await planMovedNoteLinks({
            note: moved,
            destinationPath: 'Child',
            notes: NOTES,
            folderPathByNote: FOLDER_PATH_BY_NOTE,
            folders: FOLDERS_WITH_FOLDER,
            currentNotes: NOTES
        })

        expect(plan.changedNotes).toHaveLength(1)
        expect(plan.changedNotes[0].note).toBe('See [[Child/Idea|Idea]]')
    })

    test('leaves links alone when the title is unique', async () => {
        const unique = [moved, linker]

        const plan = await planMovedNoteLinks({
            note: moved,
            destinationPath: 'Child',
            notes: unique,
            folderPathByNote: new Map([['Idea.md', ''], ['Index.md', '']]),
            folders: FOLDERS_WITH_FOLDER,
            currentNotes: unique
        })

        expect(plan.changedNotes).toEqual([])
    })
})
