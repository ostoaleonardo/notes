import { openDailyNote } from '../open-daily-note'

jest.mock('@/shared/utils/note-body', () => ({
    noteBodies: { get: jest.fn(async () => 'body') }
}))

const root = { repositoryId: 'repo', path: '' }
const work = { repositoryId: 'repo', path: 'Work' }

const setup = (overrides = {}) => {
    const deps = {
        append: undefined,
        settings: { folderPath: '', template: '', format: 'YYYY-MM-DD' },
        language: 'en',
        notes: [],
        folders: [root, work],
        folderExists: jest.fn(() => true),
        ensureSubfolders: jest.fn(async (base, names) => [base, ...names].filter(Boolean).join('/')),
        getTemplate: jest.fn(),
        renderTemplate: jest.fn((content, title) => content.replace('{{title}}', title)),
        saveNote: jest.fn(async () => ({ path: 'saved.md' })),
        updateNote: jest.fn(),
        updateSettings: jest.fn(),
        getDate: () => 123,
        ...overrides
    }

    return { deps, run: () => openDailyNote(deps) }
}

describe('open daily note', () => {
    beforeEach(() => {
        jest.useFakeTimers().setSystemTime(new Date(2024, 0, 5))
    })

    afterEach(() => {
        jest.useRealTimers()
    })

    test('creates the note of the day when it does not exist', async () => {
        const { deps, run } = setup()

        expect(await run()).toBe('saved.md')
        expect(deps.saveNote).toHaveBeenCalledWith(
            { title: '2024-01-05', note: '', tags: [], createdAt: 123 },
            ''
        )
    })

    test('creates the note in the folder at the configured path', async () => {
        const { deps, run } = setup({
            settings: { folderPath: 'Work', template: '', format: 'YYYY-MM-DD' }
        })

        await run()

        expect(deps.saveNote.mock.calls[0][1]).toBe('Work')
    })

    test('returns the existing note without creating another', async () => {
        const { deps, run } = setup({
            notes: [{ folderPath: '', title: '2024-01-05', path: 'existing' }]
        })

        expect(await run()).toBe('existing')
        expect(deps.saveNote).not.toHaveBeenCalled()
        expect(deps.ensureSubfolders).not.toHaveBeenCalled()
    })

    test('appends shared content to the existing note', async () => {
        const { deps, run } = setup({
            append: 'shared',
            notes: [{ folderPath: '', title: '2024-01-05', path: 'existing' }]
        })

        await run()

        expect(deps.updateNote.mock.calls[0][0].note).toContain('shared')
    })

    test('returns null when the folder is gone', async () => {
        const { deps, run } = setup({ folderExists: jest.fn(() => false) })

        expect(await run()).toBeNull()
        expect(deps.saveNote).not.toHaveBeenCalled()
    })

    test('seeds the note from the configured template', async () => {
        const { deps, run } = setup({
            settings: { folderPath: '', template: 'daily.md', format: 'YYYY-MM-DD' },
            getTemplate: jest.fn(async () => ({ content: 'Day {{title}}' }))
        })

        await run()

        expect(deps.saveNote.mock.calls[0][0].note).toBe('Day 2024-01-05')
    })

    test('clears a template setting that points to a missing template', async () => {
        const { deps, run } = setup({
            settings: { folderPath: '', template: 'gone.md', format: 'YYYY-MM-DD' },
            getTemplate: jest.fn(async () => null)
        })

        await run()

        expect(deps.updateSettings).toHaveBeenCalledWith({ template: '' })
        expect(deps.saveNote.mock.calls[0][0].note).toBe('')
    })

    describe('with folders in the format', () => {
        const settings = { folderPath: '', template: '', format: 'YYYY/MM/DD' }

        test('creates the folders and saves the note in the last one', async () => {
            const { deps, run } = setup({ settings })

            await run()

            expect(deps.ensureSubfolders).toHaveBeenCalledWith('', ['2024', '01'])
            expect(deps.saveNote).toHaveBeenCalledWith(
                { title: '05', note: '', tags: [], createdAt: 123 },
                '2024/01'
            )
        })

        test('opens the note that is already inside the folders', async () => {
            const { deps, run } = setup({
                settings,
                notes: [{ folderPath: '2024/01', title: '05', path: 'existing' }]
            })

            expect(await run()).toBe('existing')
            expect(deps.saveNote).not.toHaveBeenCalled()
        })

        test('opens the note of the folder it could reach instead of duplicating it', async () => {
            const { deps, run } = setup({
                settings,
                ensureSubfolders: jest.fn(async () => '2024'),
                notes: [{ folderPath: '2024', title: '05', path: 'reached' }]
            })

            expect(await run()).toBe('reached')
            expect(deps.saveNote).not.toHaveBeenCalled()
        })

        test('saves in the folder it could reach when the rest is refused', async () => {
            const { deps, run } = setup({
                settings,
                ensureSubfolders: jest.fn(async () => '2024')
            })

            await run()

            expect(deps.saveNote.mock.calls[0][1]).toBe('2024')
        })
    })
})
