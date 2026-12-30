import { renderHook } from '@testing-library/react-native'

import { useBlockLoader } from '../use-block-loader'

const mockNotes = new Map([
    ['r/A.md', { path: 'r/A.md', title: 'A', note: 'Key idea ^idea\n\nPlain paragraph' }]
])

jest.mock('@/shared/utils/link-index', () => require('../../../../../../jest/fake-link-index'))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'r' } })
}))

jest.mock('@/shared/hooks/use-notes', () => ({
    useNotes: () => ({ notes: [...mockNotes.values()] })
}))

jest.mock('@/shared/hooks/use-note-actions', () => ({
    useNoteActions: () => ({ getNote: (path) => mockNotes.get(path) || {} })
}))

describe('block loader', () => {
    test('loads the blocks of the note a link target points to', async () => {
        const { result } = await renderHook(() => useBlockLoader('r/B.md'))

        expect(await result.current('A')).toEqual({
            path: 'r/A.md',
            labeled: [{ id: 'idea', preview: 'Key idea' }],
            unlabeled: [{ preview: 'Plain paragraph' }]
        })
    })

    test('hides the unlabeled blocks of the note being edited', async () => {
        const { result } = await renderHook(() => useBlockLoader('r/A.md'))

        expect((await result.current('A')).unlabeled).toEqual([])
    })

    test('returns nothing for a target that matches no note', async () => {
        const { result } = await renderHook(() => useBlockLoader('r/B.md'))

        expect(await result.current('Missing')).toBeNull()
    })
})
