import { renderHook } from '@testing-library/react-native'

import { useRepositorySync } from '../use-repository-sync'

const repo = (id) => ({ id, name: id, createdAt: 1 })

const root = repo('root')
const other = repo('other')

const kept = { path: 'kept', uri: '/root/kept' }
const removed = { path: 'removed', uri: '/root/removed' }

const setup = async ({
    repositories,
    folderEntries = {},
    activeRepositoryId = '',
    busy = false,
    existingUris = null,
    scans = {}
}) => {
    const props = {
        repositories,
        folderEntries,
        activeRepositoryId,
        busyRef: { current: busy },
        folderExists: jest.fn((uri) => !existingUris || existingUris.includes(uri)),
        scanFolderEntries: jest.fn(async (uri) => {
            const entries = scans[uri]
            if (entries instanceof Error) throw entries
            return entries ?? []
        }),
        deleteFolderIndex: jest.fn(),
        persistRepositories: jest.fn(() => Promise.resolve()),
        persistFolderEntries: jest.fn(() => Promise.resolve()),
        persistActiveRepository: jest.fn(() => Promise.resolve()),
        setScanningFolders: jest.fn()
    }

    const hook = await renderHook(() => useRepositorySync(props))

    return { props, ...hook }
}

describe('repository sync', () => {
    test('reports the folder scan as running until it ends', async () => {
        const { props, result } = await setup({ repositories: [root] })

        await result.current.reconcileFolders()

        expect(props.setScanningFolders.mock.calls).toEqual([[true], [false]])
    })

    test('does nothing while another operation is busy', async () => {
        const { props, result } = await setup({ repositories: [root], busy: true })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).not.toHaveBeenCalled()
    })

    test('discards the scan when another operation started meanwhile', async () => {
        const { props, result } = await setup({ repositories: [root] })
        props.scanFolderEntries.mockImplementation(async () => {
            props.busyRef.current = true
            return [kept]
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).not.toHaveBeenCalled()
    })

    test('does not persist when every tracked folder still exists on disk', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [kept] },
            scans: { root: [kept] }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).not.toHaveBeenCalled()
        expect(props.persistRepositories).not.toHaveBeenCalled()
    })

    test('drops the folders that disappeared from disk and their index', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [kept, removed] },
            scans: { root: [kept] }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [kept] })
        expect(props.deleteFolderIndex).toHaveBeenCalledTimes(1)
        expect(props.deleteFolderIndex).toHaveBeenCalledWith('root', 'removed')
    })

    test('adds the folders created on disk', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [] },
            scans: { root: [kept] }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [kept] })
        expect(props.deleteFolderIndex).not.toHaveBeenCalled()
    })

    test('drops a repository whose directory no longer exists with its index', async () => {
        const { props, result } = await setup({
            repositories: [root, other],
            folderEntries: { root: [kept], other: [] },
            existingUris: ['other']
        })

        await result.current.reconcileFolders()

        expect(props.persistRepositories).toHaveBeenCalledWith([other])
        expect(props.persistFolderEntries).toHaveBeenCalledWith({ other: [] })
        expect(props.deleteFolderIndex).toHaveBeenCalledWith('root', '')
    })

    test('treats an unreadable repository as having no folders', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [kept] },
            scans: { root: new Error('denied') }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [] })
    })

    test('clears the active repository when it vanishes so the user picks another', async () => {
        const { props, result } = await setup({
            repositories: [root, other],
            folderEntries: { root: [], other: [] },
            activeRepositoryId: 'root',
            existingUris: ['other']
        })

        await result.current.reconcileFolders()

        expect(props.persistActiveRepository).toHaveBeenCalledWith('')
    })

    test('clears the active repository when none remain', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [] },
            activeRepositoryId: 'root',
            existingUris: []
        })

        await result.current.reconcileFolders()

        expect(props.persistActiveRepository).toHaveBeenCalledWith('')
    })

    test('keeps the active repository when it still exists', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [] },
            activeRepositoryId: 'root'
        })

        await result.current.reconcileFolders()

        expect(props.persistActiveRepository).not.toHaveBeenCalled()
    })
})
