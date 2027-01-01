import { renderHook } from '@testing-library/react-native'
import { useEmbedLookup } from '../use-embed-lookup'

const mockFindFiles = jest.fn(async () => [])

jest.mock('../use-file-finder', () => ({
    useFileFinder: () => mockFindFiles
}))
jest.mock('../use-pdf-embed', () => ({
    usePdfEmbed: () => false
}))
jest.mock('@/shared/hooks/use-notes', () => ({
    useNotes: () => ({ notes: [] })
}))
jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'repo' } })
}))
jest.mock('@/features/editor/native/utils/note-embeds', () => ({
    loadEmbedNotes: jest.fn()
}))
jest.mock('@/features/editor/native/utils/resolve-url', () => ({
    resolveUrl: jest.fn()
}))

describe('media lookup from the editor', () => {
    test('searches from the open note when the webview sends no path', async () => {
        const { result } = await renderHook(() => useEmbedLookup('a/Open.md'))

        await result.current.onResolveMedia(['x.png'], null)
        await result.current.onResolveMedia(['x.png'], '')
        await result.current.onResolveMedia(['x.png'], 'b/Child.md')

        expect(mockFindFiles.mock.calls.map(([path]) => path)).toEqual([
            'a/Open.md',
            'a/Open.md',
            'b/Child.md'
        ])
    })
})
