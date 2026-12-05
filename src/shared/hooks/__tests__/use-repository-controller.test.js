import { useState } from 'react'
import { act, renderHook } from '@testing-library/react-native'

import { useRepositoryController } from '../use-repository-controller'
import { RepositoryStateContext } from '@/shared/context/repository-state-context'

let mockPro = false
let mockUuidCounter = 0

const mockFileStorage = {
    scanMarkdownFiles: jest.fn(() => []),
    scanSubdirectories: jest.fn(async () => []),
    deleteFolderIndex: jest.fn(),
    writeNoteFile: jest.fn(),
    createSubdirectory: jest.fn(),
    deleteDirectory: jest.fn(),
    removeFolder: jest.fn(async () => {}),
    renameFolder: jest.fn(),
    directoryExists: jest.fn(() => true),
    findDirectory: jest.fn(() => undefined),
    getOrCreateTemplatesFolder: jest.fn(() => ({ uri: 'content://fake/templates' })),
    getOrCreateImagesFolder: jest.fn(() => ({ uri: 'content://fake/images' }))
}

const mockSetItem = jest.fn()

jest.mock('@react-native-async-storage/async-storage', () => ({
    default: {}
}))
jest.mock('expo-crypto', () => ({
    randomUUID: () => `uuid-${++mockUuidCounter}`
}))
jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))
jest.mock('../use-storage', () => ({
    useStorage: () => ({ setItem: mockSetItem })
}))
jest.mock('../use-pro', () => ({
    usePro: () => ({ pro: mockPro })
}))

const renderFoldersHook = (initialFolders = [], activeFolderId = '') => {
    const Wrapper = ({ children }) => {
        const [folders, setFolders] = useState(initialFolders)
        const [activeId, setActiveId] = useState(activeFolderId)

        return (
            <RepositoryStateContext.Provider
                value={{
                    folders,
                    setFolders,
                    activeFolderId: activeId,
                    setActiveFolderId: setActiveId,
                    loading: false,
                    busyRef: { current: false }
                }}
            >
                {children}
            </RepositoryStateContext.Provider>
        )
    }

    return renderHook(() => useRepositoryController(), { wrapper: Wrapper })
}

beforeEach(() => {
    jest.clearAllMocks()
    mockPro = false
    mockUuidCounter = 0
})

describe('add subfolder permission', () => {
    test('allows a first subfolder on a free-tier root repository', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        mockFileStorage.createSubdirectory.mockReturnValue({ uri: 'content://new', name: 'new' })

        const { result } = await renderFoldersHook([root])

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('root-1', 'first')
        })

        expect(outcome).not.toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).toHaveBeenCalled()
    })

    test('blocks a second subfolder on a free-tier root repository', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const existingChild = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        const { result } = await renderFoldersHook([root, existingChild])

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('root-1', 'second')
        })

        expect(outcome).toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).not.toHaveBeenCalled()
    })

    test('blocks any subfolder nested deeper than one level on free tier', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        const { result } = await renderFoldersHook([root, child])

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('root-1/child', 'grandchild')
        })

        expect(outcome).toBe('pro_required')
    })

    test('allows nested and repeated subfolders when pro', async () => {
        mockPro = true

        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        mockFileStorage.createSubdirectory.mockReturnValue({ uri: 'content://new', name: 'new' })

        const { result } = await renderFoldersHook([root, child])

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('root-1/child', 'grandchild')
        })

        expect(outcome).not.toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).toHaveBeenCalled()
    })
})

describe('delete folder', () => {
    test('refuses to remove a folder that is an ancestor of the active one', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        const { result } = await renderFoldersHook([root, child], 'root-1/child')

        let outcome
        await act(async () => {
            outcome = await result.current.deleteFolder('root-1')
        })

        expect(outcome).toBe('active')
        expect(mockFileStorage.deleteDirectory).not.toHaveBeenCalled()
    })

    test('removes a folder and its descendants unless it holds the active one', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const other = { id: 'other-1', uri: 'content://other-1', parentId: null }
        const child = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        const { result } = await renderFoldersHook([root, other, child], 'other-1')

        let outcome
        await act(async () => {
            outcome = await result.current.deleteFolder('root-1')
        })

        expect(outcome).toEqual(root)
        expect(mockFileStorage.deleteDirectory).toHaveBeenCalledWith('content://root-1')
    })

    test('reports an error and keeps the repository when its directory cannot be deleted', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const other = { id: 'other-1', uri: 'content://other-1', parentId: null }
        const { result } = await renderFoldersHook([root, other], 'other-1')

        mockFileStorage.deleteDirectory.mockImplementationOnce(() => {
            throw new Error('denied')
        })

        let outcome
        await act(async () => {
            outcome = await result.current.deleteFolder('root-1')
        })

        expect(outcome).toBe('error')
        expect(result.current.folders.map((folder) => folder.id)).toContain('root-1')
    })

    test('deletes the version history of a removed subfolder', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = {
            id: 'root-1/child',
            uri: 'content://root-1/child',
            alias: 'child',
            parentId: 'root-1'
        }
        const { result } = await renderFoldersHook([root, child], 'root-1')

        await act(async () => {
            await result.current.deleteFolder('root-1/child')
        })

        expect(mockFileStorage.removeFolder).toHaveBeenCalledWith({
            rootUri: 'content://root-1',
            path: 'child',
            folderIds: ['root-1/child'],
            dropVersions: true
        })
    })
})

describe('reconcile repositories', () => {
    test('drops tracked folders whose folder no longer exists on disk', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        mockFileStorage.directoryExists.mockReturnValue(false)

        const { result } = await renderFoldersHook([root], 'root-1')

        await act(async () => {
            await result.current.reconcileFolders()
        })

        expect(mockSetItem).toHaveBeenCalledWith('folders', JSON.stringify([]))
        expect(mockSetItem).toHaveBeenCalledWith('active-folder', '')
    })

    test('discovers a new subfolder created on disk outside the app', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        mockFileStorage.directoryExists.mockReturnValue(true)
        mockFileStorage.scanSubdirectories.mockImplementation(async (uri) => (
            uri === 'content://root-1' ? [{ uri: 'content://new-folder', name: 'new-folder' }] : []
        ))

        const { result } = await renderFoldersHook([root], 'root-1')

        await act(async () => {
            await result.current.reconcileFolders()
        })

        const [, persisted] = mockSetItem.mock.calls.find(([key]) => key === 'folders')
        const persistedFolders = JSON.parse(persisted)

        expect(persistedFolders).toHaveLength(2)
        expect(persistedFolders[1]).toMatchObject({
            uri: 'content://new-folder',
            parentId: 'root-1'
        })
    })
})

describe('rename repository', () => {
    test('relinks descendant uris after renaming a nested folder folder', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = {
            id: 'root-1/child',
            uri: 'content://root-1/child',
            alias: 'child',
            parentId: 'root-1'
        }
        const grandchild = {
            id: 'grand-1',
            uri: 'content://root-1/child/grand',
            alias: 'grand',
            parentId: 'root-1/child'
        }

        mockFileStorage.renameFolder.mockResolvedValue({
            path: 'renamed',
            uri: 'content://root-1/renamed'
        })
        mockFileStorage.scanSubdirectories.mockImplementation(async (uri) => {
            if (uri === 'content://root-1/renamed') {
                return [{ uri: 'content://root-1/renamed/grand', name: 'grand' }]
            }
            return []
        })

        const { result } = await renderFoldersHook([root, child, grandchild])

        await act(async () => {
            await result.current.renameFolder('root-1/child', 'renamed')
        })

        const [, persisted] = mockSetItem.mock.calls.find(([key]) => key === 'folders')
        const persistedFolders = JSON.parse(persisted)
        const persistedGrandchild = persistedFolders.find((r) => r.id === 'grand-1')

        expect(persistedGrandchild.uri).toBe('content://root-1/renamed/grand')
    })

    test('renames the folder and its version history in one native call', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = {
            id: 'root-1/child',
            uri: 'content://root-1/child',
            alias: 'child',
            parentId: 'root-1'
        }

        mockFileStorage.renameFolder.mockResolvedValue({
            path: 'renamed',
            uri: 'content://root-1/renamed'
        })

        const { result } = await renderFoldersHook([root, child])

        await act(async () => {
            await result.current.renameFolder('root-1/child', 'renamed')
        })

        expect(mockFileStorage.renameFolder).toHaveBeenCalledWith({
            rootUri: 'content://root-1',
            path: 'child',
            newName: 'renamed',
            folderIds: ['root-1/child'],
            parentUri: 'content://root-1'
        })
    })
})

describe('ensure templates folder', () => {
    test('reuses the folder already named "templates" without persisting anything', async () => {
        const root = {
            id: 'root-1',
            uri: 'content://root-1',
            parentId: null,
            templatesUri: 'content://root-1/templates'
        }
        mockFileStorage.findDirectory.mockReturnValue({
            uri: 'content://root-1/templates',
            name: 'templates'
        })

        const { result } = await renderFoldersHook([root])

        let uri
        await act(async () => {
            uri = await result.current.ensureTemplatesFolder(root)
        })

        expect(uri).toBe('content://root-1/templates')
        expect(mockFileStorage.getOrCreateTemplatesFolder).not.toHaveBeenCalled()
        expect(mockSetItem).not.toHaveBeenCalled()
    })

    test('updates the cached templatesUri when the folder is found under another uri', async () => {
        const root = {
            id: 'root-1',
            uri: 'content://root-1',
            parentId: null,
            templatesUri: 'content://root-1/stale'
        }
        mockFileStorage.findDirectory.mockReturnValue({
            uri: 'content://root-1/templates',
            name: 'templates'
        })

        const { result } = await renderFoldersHook([root])

        await act(async () => {
            await result.current.ensureTemplatesFolder(root)
        })

        const [, persisted] = mockSetItem.mock.calls.find(([key]) => key === 'folders')
        const persistedRoot = JSON.parse(persisted).find((r) => r.id === 'root-1')

        expect(persistedRoot.templatesUri).toBe('content://root-1/templates')
    })

    test('creates and seeds a templates folder when none is named "templates"', async () => {
        const root = {
            id: 'root-1',
            uri: 'content://root-1',
            parentId: null,
            templatesUri: 'content://root-1/renamed-away'
        }
        mockFileStorage.findDirectory.mockReturnValue(undefined)
        mockFileStorage.getOrCreateTemplatesFolder.mockReturnValue({
            uri: 'content://root-1/templates'
        })

        const { result } = await renderFoldersHook([root])

        let uri
        await act(async () => {
            uri = await result.current.ensureTemplatesFolder(root)
        })

        expect(uri).toBe('content://root-1/templates')
        expect(mockFileStorage.getOrCreateTemplatesFolder).toHaveBeenCalledWith('content://root-1')
    })
})

describe('get root repository', () => {
    test('resolves the root of a nested repository', async () => {
        const root = { id: 'root-1', uri: 'content://root-1', parentId: null }
        const child = { id: 'root-1/child', uri: 'content://child-1', parentId: 'root-1' }
        const grandchild = {
            id: 'grandchild-1',
            uri: 'content://grandchild-1',
            parentId: 'root-1/child'
        }
        const { result } = await renderFoldersHook([root, child, grandchild], 'root-1')

        expect(result.current.getRootRepository(grandchild)).toEqual(root)
    })
})
