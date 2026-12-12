import { renderHook } from '@testing-library/react-native'

import { useDailyNote } from '../use-daily-note'

const mockSaveNote = jest.fn()
const mockGetTemplate = jest.fn()
const mockUpdateSettings = jest.fn()
const mockFolderExists = jest.fn()

const mockActiveRepository = { id: 'repo', uri: 'content://repo' }
const mockFolders = [
    { repositoryId: 'repo', path: '', uri: 'content://repo' },
    { repositoryId: 'repo', path: 'Work', uri: 'content://repo/Work' }
]
let mockNotes = []
let mockSettings = { folderPath: '', template: '' }

jest.mock('../use-notes', () => ({
    useNotes: () => ({ notes: mockNotes, saveNote: mockSaveNote })
}))

jest.mock('../use-folders', () => ({
    useFolders: () => ({
        activeRepository: mockActiveRepository,
        folders: mockFolders
    })
}))

jest.mock('../use-templates', () => ({
    useTemplates: () => ({ getTemplate: mockGetTemplate })
}))

jest.mock('../use-render-template', () => ({
    useRenderTemplate: () => (content, title) => content.replace('{{title}}', title)
}))

jest.mock('../use-daily-note-settings', () => ({
    useDailyNoteSettings: () => ({
        settings: mockSettings,
        updateSettings: mockUpdateSettings
    })
}))

jest.mock('../use-file-storage', () => ({
    useFileStorage: () => ({ folderExists: mockFolderExists })
}))

jest.mock('@/shared/utils/daily-note', () => ({
    ...jest.requireActual('@/shared/utils/daily-note'),
    getDailyNoteTitle: () => '2024-01-05'
}))

jest.mock('@/shared/utils/date', () => ({ getDate: () => 123 }))

describe('daily note', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockNotes = []
        mockSettings = { folderPath: '', template: '' }
        mockFolderExists.mockReturnValue(true)
        mockSaveNote.mockResolvedValue({ path: 'repo::2024-01-05.md' })
    })

    test('creates the note of the day when it does not exist', async () => {
        const { result } = await renderHook(() => useDailyNote())

        const path = await result.current()

        expect(path).toBe('repo::2024-01-05.md')
        expect(mockSaveNote).toHaveBeenCalledWith(
            { title: '2024-01-05', note: '', tags: [], createdAt: 123 },
            ''
        )
    })

    test('creates the note in the folder at the configured path', async () => {
        mockSettings = { folderPath: 'Work', template: '' }
        const { result } = await renderHook(() => useDailyNote())

        await result.current()

        expect(mockSaveNote.mock.calls[0][1]).toBe('Work')
    })

    test('returns the existing note without creating another', async () => {
        mockNotes = [{ folderPath: '', title: '2024-01-05', path: 'existing' }]
        const { result } = await renderHook(() => useDailyNote())

        const path = await result.current()

        expect(path).toBe('existing')
        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('returns null when the folder folder is gone', async () => {
        mockFolderExists.mockReturnValue(false)
        const { result } = await renderHook(() => useDailyNote())

        expect(await result.current()).toBeNull()
        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('seeds the note from the configured template', async () => {
        mockSettings = { folderPath: '', template: 'daily.md' }
        mockGetTemplate.mockResolvedValue({ content: 'Day {{title}}' })
        const { result } = await renderHook(() => useDailyNote())

        await result.current()

        expect(mockSaveNote.mock.calls[0][0].note).toContain('Day')
    })

    test('clears a template setting that points to a missing template', async () => {
        mockSettings = { folderPath: '', template: 'gone.md' }
        mockGetTemplate.mockResolvedValue(null)
        const { result } = await renderHook(() => useDailyNote())

        await result.current()

        expect(mockUpdateSettings).toHaveBeenCalledWith({ template: '' })
        expect(mockSaveNote.mock.calls[0][0].note).toBe('')
    })

    test('ignores a second call while the first is running', async () => {
        const { result } = await renderHook(() => useDailyNote())

        const [first, second] = await Promise.all([result.current(), result.current()])

        expect(first).toBe('repo::2024-01-05.md')
        expect(second).toBeNull()
        expect(mockSaveNote).toHaveBeenCalledTimes(1)
    })
})
