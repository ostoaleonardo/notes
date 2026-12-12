import RepositoryEngine from 'repository-engine'

import {
    getDailyNoteTitle,
    splitDailyNotePath,
    planDailyNote,
    findAdjacentDailyNote,
    pickRandomNote
} from '../daily-note'

describe('daily note title', () => {
    test('formats the date as YYYY-MM-DD by default', () => {
        expect(getDailyNoteTitle({ date: new Date(2026, 0, 5) })).toBe('2026-01-05')
    })

    test('pads single-digit months and days', () => {
        expect(getDailyNoteTitle({ date: new Date(2026, 8, 9) })).toBe('2026-09-09')
    })

    test('uses the configured format', () => {
        expect(getDailyNoteTitle({
            date: new Date(2026, 8, 9),
            format: 'YYYY-MM'
        })).toBe('2026-09')
    })

    test('falls back to the default format when the configured one is invalid', () => {
        RepositoryEngine.checkTitleFormat.mockReturnValueOnce('no_date_token')

        expect(getDailyNoteTitle({
            date: new Date(2026, 8, 9),
            format: 'abc'
        })).toBe('2026-09-09')
    })
})

describe('split daily note path', () => {
    test('separates the folders from the note name', () => {
        expect(splitDailyNotePath('2026/12/12')).toEqual({
            subfolders: ['2026', '12'],
            title: '12'
        })
    })

    test('has no folders when the format has no slash', () => {
        expect(splitDailyNotePath('2026-12-12')).toEqual({
            subfolders: [],
            title: '2026-12-12'
        })
    })
})

describe('plan daily note', () => {
    const root = { path: '', repositoryId: 'repo' }
    const child = { path: 'child', repositoryId: 'repo' }
    const title = '2026-01-05'
    const allExist = () => true

    const plan = (overrides, folderExists = allExist) => planDailyNote({
        title,
        notes: [],
        folderPath: '',
        folders: [root, child],
        ...overrides
    }, folderExists)

    test('targets the repository root when no folder is selected', () => {
        expect(plan().folder).toBe(root)
    })

    test('targets the selected subfolder', () => {
        expect(plan({ folderPath: 'child' }).folder).toBe(child)
    })

    test('falls back to the repository root when the selected folder is unknown', () => {
        expect(plan({ folderPath: 'gone' }).folder).toBe(root)
    })

    test('falls back to the repository root when the selected folder is missing on disk', () => {
        const folderExists = (_, path) => path !== child.path
        expect(plan({ folderPath: 'child' }, folderExists).folder).toBe(root)
    })

    test('checks the folders of the repository that owns them', () => {
        const folderExists = jest.fn(() => true)

        plan({ folderPath: 'child' }, folderExists)

        expect(folderExists).toHaveBeenCalledWith('repo', 'child')
    })

    test('returns null when no target folder exists on disk', () => {
        expect(plan({ folderPath: 'child' }, () => false)).toBeNull()
    })

    test('finds the existing note in the target folder', () => {
        const note = { folderPath: 'child', title, path: 'child/2026-01-05.md' }

        expect(plan({ folderPath: 'child', notes: [note] }).existing).toBe(note)
    })

    test('targets the subfolders of the format inside the daily note folder', () => {
        const result = plan({ folderPath: 'child', subfolders: ['2026', '12'] })

        expect(result.targetPath).toBe('child/2026/12')
    })

    test('finds the existing note inside the subfolders', () => {
        const note = { folderPath: '2026/12', title: '12', path: '2026/12/12.md' }

        expect(plan({ title: '12', subfolders: ['2026', '12'], notes: [note] }).existing).toBe(note)
    })

    test('ignores a note with the same title in another folder', () => {
        const note = { folderPath: '', title, path: '2026-01-05.md' }

        expect(plan({ folderPath: 'child', notes: [note] }).existing).toBeUndefined()
    })
})

describe('adjacent daily notes', () => {
    const daily = (title, folderPath = '') => ({ title, folderPath, path: title })
    const notes = [
        daily('2026-01-01'),
        daily('2026-01-05'),
        daily('2026-01-09'),
        daily('2026-01-07', 'other'),
        { title: 'Meeting', folderPath: '', path: 'Meeting' }
    ]

    test('finds the closest earlier daily note skipping gaps', () => {
        expect(findAdjacentDailyNote(notes, notes[1], 'previous')).toBe(notes[0])
    })

    test('finds the closest later daily note skipping gaps', () => {
        expect(findAdjacentDailyNote(notes, notes[1], 'next')).toBe(notes[2])
    })

    test('asks the engine with the date names of the language', () => {
        findAdjacentDailyNote(notes, notes[1], 'previous', 'MMMM YYYY', 'en')

        const names = RepositoryEngine.adjacentDailyTitle.mock.calls.at(-1)[4]

        expect(names).toHaveLength(40)
        expect(names).toContain('January')
    })

    test('ignores daily notes of other folders', () => {
        expect(findAdjacentDailyNote(notes, notes[2], 'next')).toBeNull()
    })

    test('navigates by the configured format and not by the text order', () => {
        RepositoryEngine.adjacentDailyTitle.mockReturnValueOnce('31-12-2025')
        const list = [daily('31-12-2025'), daily('02-01-2026')]

        expect(findAdjacentDailyNote(list, list[1], 'previous', 'DD-MM-YYYY')).toBe(list[0])
        expect(RepositoryEngine.adjacentDailyTitle).toHaveBeenLastCalledWith(
            ['31-12-2025', '02-01-2026'],
            '02-01-2026',
            'DD-MM-YYYY',
            true,
            expect.any(Array)
        )
    })

    test('returns null when the current note is not a daily note', () => {
        expect(findAdjacentDailyNote(notes, notes[4], 'next')).toBeNull()
        expect(findAdjacentDailyNote(notes, null, 'next')).toBeNull()
    })
})

describe('random note', () => {
    const notes = [{ path: 'a' }, { path: 'b' }, { path: 'c' }]

    test('picks by the random value and never the excluded note', () => {
        expect(pickRandomNote(notes, 'a', () => 0)).toBe(notes[1])
        expect(pickRandomNote(notes, 'a', () => 0.99)).toBe(notes[2])
    })

    test('returns null when there is nothing else to open', () => {
        expect(pickRandomNote([{ path: 'a' }], 'a')).toBeNull()
        expect(pickRandomNote([], '')).toBeNull()
    })
})
