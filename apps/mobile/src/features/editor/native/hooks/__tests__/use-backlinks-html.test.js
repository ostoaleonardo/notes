import { act, renderHook } from '@testing-library/react-native'

import { useBacklinksHtml } from '../use-backlinks-html'

jest.mock('@/shared/utils/link-index', () => require('../../../../../../jest/fake-link-index'))

const mockNotes = [
    { path: 'r/Target.md', title: 'Target', note: '' },
    { path: 'r/Source.md', title: 'Source', note: 'see [[Target]]' },
    { path: 'r/Mention.md', title: 'Mention', note: 'about Target here' }
]

const mockTranslate = (key) => key

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: mockTranslate })
}))
const mockFolderPathByNote = new Map(mockNotes.map((note) => [note.path, '']))

const mockActiveRepository = { id: 'r', repositoryId: '/r' }

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeRepository: mockActiveRepository })
}))

jest.mock('@/shared/hooks/use-notes', () => ({
    useNotes: () => ({
        notes: mockNotes,
        folderPathByNote: mockFolderPathByNote
    })
}))

let idleCallbacks

beforeEach(() => {
    idleCallbacks = []
    jest.spyOn(global, 'requestIdleCallback').mockImplementation((callback) => idleCallbacks.push(callback))
    jest.spyOn(global, 'cancelIdleCallback').mockImplementation(() => {})
})

afterEach(() => {
    jest.restoreAllMocks()
})

const settle = () => act(async () => {})

describe('backlinks html', () => {
    test('is empty when backlinks are disabled', async () => {
        const { result } = await renderHook(() => useBacklinksHtml('r/Target.md', false))

        expect(result.current).toBe('')
    })

    test('lists the notes linking to the target when enabled', async () => {
        const { result } = await renderHook(() => useBacklinksHtml('r/Target.md', true))
        await settle()

        expect(result.current).toContain('Source')
        expect(result.current).toContain('title.backlinks')
    })

    test('is empty when nothing links to the note', async () => {
        const { result } = await renderHook(() => useBacklinksHtml('r/Source.md', true))
        await settle()

        expect(result.current).toBe('')
    })

    test('adds the unlinked mentions after the idle callback', async () => {
        const { result } = await renderHook(() => useBacklinksHtml('r/Target.md', true))
        await settle()

        expect(result.current).not.toContain('title.unlinked_mentions')

        await act(async () => {
            idleCallbacks.forEach((callback) => callback())
        })
        await settle()

        expect(result.current).toContain('title.unlinked_mentions')
        expect(result.current).toContain('Mention')
    })
})
