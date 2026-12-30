import { renderHook } from '@testing-library/react-native'

import { useDefaultNoteFolder } from '../use-default-note-folder'

let mockFolders = {}
let mockSettings = {}

jest.mock('../use-repository-settings', () => ({
    useRepositorySettings: () => ({ settings: mockSettings })
}))

jest.mock('../use-folders', () => ({
    useFolders: () => mockFolders
}))

const ROOT = { path: '', uri: 'content://repo', name: 'repo', parentPath: null }
const CHILD = { path: 'Work', uri: 'content://repo/Work', name: 'Work', parentPath: '' }

const setup = (settings) => {
    mockSettings = settings

    return renderHook(() => useDefaultNoteFolder())
}

describe('default note folder', () => {
    beforeEach(() => {
        mockFolders = { folders: [ROOT, CHILD] }
    })

    test('is the repository root with the root location', async () => {
        const { result } = await setup({ newFileLocation: 'root', newFileFolderPath: '' })

        expect(result.current).toBe('')
    })

    test('is the folder at the configured path', async () => {
        const { result } = await setup({ newFileLocation: 'folder', newFileFolderPath: 'Work' })

        expect(result.current).toBe('Work')
    })

    test('ignores a configured path that is not in the tree', async () => {
        const { result } = await setup({ newFileLocation: 'folder', newFileFolderPath: 'Gone' })

        expect(result.current).toBe('')
    })

    test('is the repository root while there are no folders', async () => {
        mockFolders = { folders: [] }

        const { result } = await setup({ newFileLocation: 'root', newFileFolderPath: '' })

        expect(result.current).toBe('')
    })
})
