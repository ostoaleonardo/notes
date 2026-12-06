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

const ROOT = { id: 'root-1', uri: 'content://root-1', name: 'Root', createdAt: 1 }
const OTHER = { id: 'other-1', uri: 'content://other-1', name: 'Other', createdAt: 2 }
const CHILD_ENTRY = { path: 'child', uri: 'content://root-1/child' }

const renderRepositoryHook = ({
    repositories = [ROOT],
    folderEntries = {},
    activeRepositoryId = ''
} = {}) => {
    const Wrapper = ({ children }) => {
        const [repositoryList, setRepositories] = useState(repositories)
        const [entries, setFolderEntries] = useState(folderEntries)
        const [activeId, setActiveRepositoryId] = useState(activeRepositoryId)

        return (
            <RepositoryStateContext.Provider
                value={{
                    repositories: repositoryList,
                    setRepositories,
                    folderEntries: entries,
                    setFolderEntries,
                    activeRepositoryId: activeId,
                    setActiveRepositoryId,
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

const persistedValue = (key) => {
    const [, value] = mockSetItem.mock.calls.find(([name]) => name === key)

    return JSON.parse(value)
}

beforeEach(() => {
    jest.clearAllMocks()
    mockPro = false
    mockUuidCounter = 0
})

describe('add subfolder permission', () => {
    test('allows a first subfolder on a free-tier repository', async () => {
        mockFileStorage.createSubdirectory.mockReturnValue({ uri: 'content://new', name: 'new' })
        const { result } = await renderRepositoryHook({ activeRepositoryId: ROOT.id })

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('', 'first')
        })

        expect(outcome).not.toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).toHaveBeenCalled()
    })

    test('blocks a second subfolder on a free-tier repository', async () => {
        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('', 'second')
        })

        expect(outcome).toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).not.toHaveBeenCalled()
    })

    test('blocks any subfolder nested deeper than one level on free tier', async () => {
        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('child', 'grandchild')
        })

        expect(outcome).toBe('pro_required')
    })

    test('allows nested and repeated subfolders when pro', async () => {
        mockPro = true
        mockFileStorage.createSubdirectory.mockReturnValue({ uri: 'content://new', name: 'new' })

        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        let outcome
        await act(async () => {
            outcome = await result.current.addSubfolder('child', 'grandchild')
        })

        expect(outcome).not.toBe('pro_required')
        expect(mockFileStorage.createSubdirectory).toHaveBeenCalled()
    })
})

describe('delete repository', () => {
    test('refuses to delete the active repository', async () => {
        const { result } = await renderRepositoryHook({
            repositories: [ROOT, OTHER],
            activeRepositoryId: ROOT.id
        })

        let outcome
        await act(async () => {
            outcome = await result.current.deleteRepository(ROOT.id)
        })

        expect(outcome).toBe('active')
        expect(mockFileStorage.deleteDirectory).not.toHaveBeenCalled()
    })

    test('deletes the directory of an inactive repository', async () => {
        const { result } = await renderRepositoryHook({
            repositories: [ROOT, OTHER],
            activeRepositoryId: OTHER.id
        })

        let outcome
        await act(async () => {
            outcome = await result.current.deleteRepository(ROOT.id)
        })

        expect(outcome).toEqual(ROOT)
        expect(mockFileStorage.deleteDirectory).toHaveBeenCalledWith('content://root-1')
        expect(result.current.repositories.map((item) => item.id)).toEqual(['other-1'])
    })

    test('reports an error and keeps the repository when its directory cannot be deleted', async () => {
        const { result } = await renderRepositoryHook({
            repositories: [ROOT, OTHER],
            activeRepositoryId: OTHER.id
        })

        mockFileStorage.deleteDirectory.mockImplementationOnce(() => {
            throw new Error('denied')
        })

        let outcome
        await act(async () => {
            outcome = await result.current.deleteRepository(ROOT.id)
        })

        expect(outcome).toBe('error')
        expect(result.current.repositories.map((item) => item.id)).toContain('root-1')
    })
})

describe('delete folder', () => {
    test('deletes the version history of a removed folder and forgets its path', async () => {
        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        await act(async () => {
            await result.current.deleteFolder('child')
        })

        expect(mockFileStorage.removeFolder).toHaveBeenCalledWith({
            repositoryId: 'root-1',
            rootUri: 'content://root-1',
            folderPath: 'child',
            dropVersions: true
        })
        expect(persistedValue('folder-paths')).toEqual({ 'root-1': [] })
        expect(mockFileStorage.deleteFolderIndex).toHaveBeenCalledWith('root-1', 'child')
    })
})

describe('reconcile repositories', () => {
    test('drops repositories whose directory no longer exists on disk', async () => {
        mockFileStorage.directoryExists.mockReturnValue(false)

        const { result } = await renderRepositoryHook({ activeRepositoryId: ROOT.id })

        await act(async () => {
            await result.current.reconcileFolders()
        })

        expect(persistedValue('folders')).toEqual([])
        expect(mockSetItem).toHaveBeenCalledWith('active-folder', '')
        expect(mockFileStorage.deleteFolderIndex).toHaveBeenCalledWith('root-1', '')
    })

    test('discovers a new folder created on disk outside the app', async () => {
        mockFileStorage.directoryExists.mockReturnValue(true)
        mockFileStorage.scanSubdirectories.mockImplementation(async (rootUri, folderPath) => (
            rootUri === 'content://root-1' && folderPath === '' ? [{ uri: 'content://new-folder', name: 'new-folder' }] : []
        ))

        const { result } = await renderRepositoryHook({ activeRepositoryId: ROOT.id })

        await act(async () => {
            await result.current.reconcileFolders()
        })

        expect(persistedValue('folder-paths')).toEqual({
            'root-1': [{ path: 'new-folder', uri: 'content://new-folder' }]
        })
    })
})

describe('rename folder', () => {
    test('rescans the repository after renaming a nested folder', async () => {
        mockFileStorage.renameFolder.mockResolvedValue({
            path: 'renamed',
            uri: 'content://root-1/renamed'
        })
        mockFileStorage.scanSubdirectories.mockImplementation(async (rootUri, folderPath) => (
            rootUri === 'content://root-1' && folderPath === '' ? [{ uri: 'content://root-1/renamed', name: 'renamed' }] : []
        ))

        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        await act(async () => {
            await result.current.renameFolder('child', 'renamed')
        })

        expect(persistedValue('folder-paths')).toEqual({
            'root-1': [{ path: 'renamed', uri: 'content://root-1/renamed' }]
        })
    })

    test('renames the folder and its version history in one native call', async () => {
        mockFileStorage.renameFolder.mockResolvedValue({
            path: 'renamed',
            uri: 'content://root-1/renamed'
        })

        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        await act(async () => {
            await result.current.renameFolder('child', 'renamed')
        })

        expect(mockFileStorage.renameFolder).toHaveBeenCalledWith({
            repositoryId: 'root-1',
            rootUri: 'content://root-1',
            folderPath: 'child',
            newName: 'renamed'
        })
    })
})

describe('rename repository', () => {
    test('persists the new name without touching the disk', async () => {
        const { result } = await renderRepositoryHook({ activeRepositoryId: ROOT.id })

        await act(async () => {
            await result.current.renameRepository('root-1', 'Renamed')
        })

        expect(persistedValue('folders')[0].name).toBe('Renamed')
        expect(mockFileStorage.renameFolder).not.toHaveBeenCalled()
    })
})

describe('ensure templates folder', () => {
    test('reuses the folder already named "templates" without persisting anything', async () => {
        mockFileStorage.findDirectory.mockReturnValue({
            uri: 'content://root-1/templates',
            name: 'templates'
        })

        const { result } = await renderRepositoryHook()

        let uri
        await act(async () => {
            uri = await result.current.ensureTemplatesFolder(ROOT)
        })

        expect(uri).toBe('content://root-1/templates')
        expect(mockFileStorage.getOrCreateTemplatesFolder).not.toHaveBeenCalled()
        expect(mockSetItem).not.toHaveBeenCalled()
    })

    test('creates and seeds a templates folder when none is named "templates"', async () => {
        mockFileStorage.findDirectory.mockReturnValue(undefined)
        mockFileStorage.getOrCreateTemplatesFolder.mockReturnValue({
            uri: 'content://root-1/templates'
        })

        const { result } = await renderRepositoryHook()

        let uri
        await act(async () => {
            uri = await result.current.ensureTemplatesFolder(ROOT)
        })

        expect(uri).toBe('content://root-1/templates')
        expect(mockFileStorage.getOrCreateTemplatesFolder).toHaveBeenCalledWith('content://root-1')
    })
})

describe('repository folders', () => {
    test('derives the folders of the active repository from the stored paths', async () => {
        const { result } = await renderRepositoryHook({
            activeRepositoryId: ROOT.id,
            folderEntries: { [ROOT.id]: [CHILD_ENTRY] }
        })

        expect(result.current.folders.map((folder) => folder.path)).toEqual(['', 'child'])
        expect(result.current.activeRepository).toEqual(ROOT)
    })
})
