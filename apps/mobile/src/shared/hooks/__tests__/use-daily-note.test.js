import { renderHook } from '@testing-library/react-native'

import { useDailyNote } from '../use-daily-note'

const mockOpenDailyNote = jest.fn()
let mockActiveRepository = { id: 'repo' }

jest.mock('../use-notes', () => ({
    useNotes: () => ({ notes: [], saveNote: jest.fn(), updateNote: jest.fn() })
}))

jest.mock('../use-folders', () => ({
    useFolders: () => ({
        activeRepository: mockActiveRepository,
        folders: [],
        ensureSubfolders: jest.fn()
    })
}))

jest.mock('../use-templates', () => ({
    useTemplates: () => ({ getTemplate: jest.fn() })
}))

jest.mock('../use-render-template', () => ({
    useRenderTemplate: () => jest.fn()
}))

jest.mock('../use-language', () => ({
    useLanguage: () => ({ currentLanguage: 'es' })
}))

jest.mock('../use-daily-note-settings', () => ({
    useDailyNoteSettings: () => ({
        settings: { folderPath: '', template: '', format: 'YYYY-MM-DD' },
        updateSettings: jest.fn()
    })
}))

jest.mock('../use-file-storage', () => ({
    useFileStorage: () => ({ folderExists: jest.fn() })
}))

jest.mock('@/shared/utils/open-daily-note', () => ({
    openDailyNote: (deps) => mockOpenDailyNote(deps)
}))

describe('daily note', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockActiveRepository = { id: 'repo' }
        mockOpenDailyNote.mockResolvedValue('daily.md')
    })

    test('opens the note of the day with the current language and settings', async () => {
        const { result } = await renderHook(() => useDailyNote())

        expect(await result.current({ append: 'shared' })).toBe('daily.md')
        expect(mockOpenDailyNote).toHaveBeenCalledWith(expect.objectContaining({
            append: 'shared',
            language: 'es',
            settings: expect.objectContaining({ format: 'YYYY-MM-DD' })
        }))
    })

    test('does nothing without an active repository', async () => {
        mockActiveRepository = null
        const { result } = await renderHook(() => useDailyNote())

        expect(await result.current()).toBeNull()
        expect(mockOpenDailyNote).not.toHaveBeenCalled()
    })

    test('ignores a second call while the first is running', async () => {
        const { result } = await renderHook(() => useDailyNote())

        const [first, second] = await Promise.all([result.current(), result.current()])

        expect(first).toBe('daily.md')
        expect(second).toBeNull()
        expect(mockOpenDailyNote).toHaveBeenCalledTimes(1)
    })
})
