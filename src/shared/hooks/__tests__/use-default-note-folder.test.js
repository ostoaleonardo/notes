import { renderHook } from '@testing-library/react-native'

import { useDefaultNoteFolder } from '../use-default-note-folder'
import { RepositorySettingsContext } from '@/shared/context/repository-settings-context'

let mockFolders = {}

jest.mock('../use-folders', () => ({
    useFolders: () => mockFolders
}))

const ROOT = { id: 'root', uri: 'content://repo', alias: 'repo', parentId: null }
const CHILD = { id: 'child', uri: 'content://repo/Work', alias: 'Work', parentId: 'root' }

const setup = (settings) => renderHook(() => useDefaultNoteFolder(), {
    wrapper: ({ children }) => (
        <RepositorySettingsContext.Provider value={{ settings }}>
            {children}
        </RepositorySettingsContext.Provider>
    )
})

describe('default note folder', () => {
    beforeEach(() => {
        mockFolders = { activeFolder: ROOT, activeFolderTree: [ROOT, CHILD] }
    })

    test('is the repository root with the root location', async () => {
        const { result } = await setup({ newFileLocation: 'root', newFileFolderPath: '' })

        expect(result.current).toBe('root')
    })

    test('is the folder at the configured path', async () => {
        const { result } = await setup({ newFileLocation: 'folder', newFileFolderPath: 'Work' })

        expect(result.current).toBe('child')
    })

    test('ignores a configured path that is not in the tree', async () => {
        const { result } = await setup({ newFileLocation: 'folder', newFileFolderPath: 'Gone' })

        expect(result.current).toBe('root')
    })

    test('is empty while there is no active repository', async () => {
        mockFolders = { activeFolder: null, activeFolderTree: [] }

        const { result } = await setup({ newFileLocation: 'root', newFileFolderPath: '' })

        expect(result.current).toBe('')
    })
})
