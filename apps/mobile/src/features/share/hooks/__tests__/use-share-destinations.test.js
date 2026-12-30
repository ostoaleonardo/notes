import { act, renderHook } from '@testing-library/react-native'

import { useShareDestinations } from '../use-share-destinations'
import { logError } from '@notes/shared/utils/log-error'
import { pushOnce } from '@/shared/utils/navigation'
import { getEditorPath } from '@/shared/utils/editor-path'

const mockSaveNote = jest.fn()
const mockUpdateNote = jest.fn()
const mockOpenDaily = jest.fn()

jest.mock('@/shared/hooks/use-note-actions', () => ({
    useNoteActions: () => ({ saveNote: mockSaveNote, updateNote: mockUpdateNote })
}))
jest.mock('@/shared/hooks/use-daily-note', () => ({
    useDailyNote: () => mockOpenDaily
}))
jest.mock('@/shared/utils/daily-note', () => ({
    getDailyNoteTitle: () => '2026-11-29'
}))
jest.mock('@/shared/utils/note-body', () => ({
    noteBodies: { get: jest.fn(async (note) => note.note) }
}))
jest.mock('@/shared/utils/navigation', () => ({
    pushOnce: jest.fn()
}))
jest.mock('@notes/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

const setup = (content = 'shared text') => renderHook(() => useShareDestinations(content))

describe('share destinations', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('creates a new note with the shared text and opens it', async () => {
        mockSaveNote.mockResolvedValue({ path: 'repo/2026-11-29.md' })
        const { result } = await setup()

        await act(async () => result.current.addToNew())

        expect(mockSaveNote).toHaveBeenCalledWith({ title: '2026-11-29', note: 'shared text', tags: [] })
        expect(pushOnce).toHaveBeenCalledWith(getEditorPath('repo/2026-11-29.md'))
    })

    test('appends the shared text to the daily note and opens it', async () => {
        mockOpenDaily.mockResolvedValue('repo/Daily.md')
        const { result } = await setup()

        await act(async () => result.current.addToDaily())

        expect(mockOpenDaily).toHaveBeenCalledWith({ append: 'shared text' })
        expect(pushOnce).toHaveBeenCalledWith(getEditorPath('repo/Daily.md'))
    })

    test('appends the shared text below an existing note and opens it', async () => {
        const note = { path: 'repo/Ideas.md', title: 'Ideas', note: 'first idea' }
        const { result } = await setup()

        await act(async () => result.current.addToNote(note))

        const [updated] = mockUpdateNote.mock.calls[0]

        expect(updated.path).toBe('repo/Ideas.md')
        expect(updated.note.startsWith('first idea')).toBe(true)
        expect(updated.note.endsWith('shared text')).toBe(true)
        expect(pushOnce).toHaveBeenCalledWith(getEditorPath('repo/Ideas.md'))
    })

    test('logs a failed save and stays on the share screen', async () => {
        mockSaveNote.mockRejectedValue(new Error('disk full'))
        const { result } = await setup()

        await act(async () => result.current.addToNew())

        expect(logError).toHaveBeenCalled()
        expect(pushOnce).not.toHaveBeenCalled()
    })
})
