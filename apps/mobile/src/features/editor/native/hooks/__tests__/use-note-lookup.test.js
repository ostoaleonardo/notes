import { act, renderHook } from '@testing-library/react-native'

import { useNoteLookup } from '../use-note-lookup'
import { invalidateMediaIndex } from '@/shared/utils/media-index'

jest.mock('@/shared/utils/link-index', () => require('../../../../../../jest/fake-link-index'))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'r' } })
}))

let mockNotes = []

jest.mock('@/shared/hooks/use-notes', () => ({
    useNotes: () => ({
        notes: mockNotes,
        folderPathByNote: new Map(mockNotes.map((note) => [note.path, 'work'])),
        getNote: (path) => mockNotes.find((note) => note.path === path) || {}
    })
}))

jest.mock('@/shared/hooks/use-note-actions', () => ({
    useNoteActions: () => ({
        getNote: (path) => mockNotes.find((note) => note.path === path) || {}
    })
}))

beforeEach(() => {
    mockNotes = [
        { path: 'r/Alpha.md', title: 'Alpha', note: '' },
        { path: 'r/Beta.md', title: 'Beta', note: '' }
    ]
})

describe('note lookup', () => {
    test('resolves which link targets point to a note', async () => {
        const { result } = await renderHook(() => useNoteLookup('r/Alpha.md'))

        expect(await result.current.onResolveLinks(['Alpha', 'Missing'])).toEqual({
            Alpha: true,
            Missing: false
        })
    })

    test('searches notes by title', async () => {
        const { result } = await renderHook(() => useNoteLookup('r/Alpha.md'))

        const matches = await result.current.onSearchNotes('bet')

        expect(matches.map(({ title }) => title)).toEqual(['Beta'])
    })

    test('keeps the version while the notes do not change', async () => {
        const { result, rerender } = await renderHook(() => useNoteLookup('r/Alpha.md'))
        const first = result.current.linkVersion

        mockNotes = mockNotes.map((note) => ({ ...note }))
        await rerender()

        expect(result.current.linkVersion).toBe(first)
    })

    test('changes the version when a note is added', async () => {
        const { result, rerender } = await renderHook(() => useNoteLookup('r/Alpha.md'))
        const first = result.current.linkVersion

        mockNotes = [...mockNotes, { path: 'r/Gamma.md', title: 'Gamma', note: '' }]
        await rerender()

        expect(result.current.linkVersion).toBeGreaterThan(first)
    })

    test('changes the version when the attachments may have changed', async () => {
        const { result } = await renderHook(() => useNoteLookup('r/Alpha.md'))
        const first = result.current.linkVersion

        await act(async () => invalidateMediaIndex())

        expect(result.current.linkVersion).toBeGreaterThan(first)
    })

    test('changes the version when another note is saved', async () => {
        const { result, rerender } = await renderHook(() => useNoteLookup('r/Alpha.md'))
        const first = result.current.linkVersion

        mockNotes = [mockNotes[0], { ...mockNotes[1], updatedAt: 2 }]
        await rerender()

        expect(result.current.linkVersion).toBeGreaterThan(first)
    })

    test('keeps the version when only the open note is saved', async () => {
        const { result, rerender } = await renderHook(() => useNoteLookup('r/Alpha.md'))
        const first = result.current.linkVersion

        mockNotes = [{ ...mockNotes[0], updatedAt: 2 }, mockNotes[1]]
        await rerender()

        expect(result.current.linkVersion).toBe(first)
    })
})
