import { renderHook } from '@testing-library/react-native'

import { useRepositorySync } from '../use-repository-sync'

const repo = (id, uri) => ({ id, uri, name: id, createdAt: 1 })

const root = repo('root', 'file:///root')
const other = repo('other', 'file:///other')

const kept = { path: 'kept', uri: 'file:///root/kept' }
const removed = { path: 'removed', uri: 'file:///root/removed' }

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
        directoryExists: jest.fn((uri) => !existingUris || existingUris.includes(uri)),
        scanFolderEntries: jest.fn(async (uri) => {
            const entries = scans[uri]
            if (entries instanceof Error) throw entries
            return entries ?? []
        }),
        deleteFolderIndex: jest.fn(),
        persistRepositories: jest.fn(() => Promise.resolve()),
        persistFolderEntries: jest.fn(() => Promise.resolve()),
        persistActiveRepository: jest.fn(() => Promise.resolve())
    }

    const hook = await renderHook(() => useRepositorySync(props))

    return { props, ...hook }
}

describe('repository sync', () => {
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
            scans: { 'file:///root': [kept] }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).not.toHaveBeenCalled()
        expect(props.persistRepositories).not.toHaveBeenCalled()
    })

    test('drops the folders that disappeared from disk and their index', async () => {
        const { props, result } = await setup({
            repositories: [root],
            folderEntries: { root: [kept, removed] },
            scans: { 'file:///root': [kept] }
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
            scans: { 'file:///root': [kept] }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [kept] })
        expect(props.deleteFolderIndex).not.toHaveBeenCalled()
    })

    test('drops a repository whose directory no longer exists with its index', async () => {
        const { props, result } = await setup({
            repositories: [root, other],
            folderEntries: { root: [kept], other: [] },
            existingUris: ['file:///other']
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
            scans: { 'file:///root': new Error('denied') }
        })

        await result.current.reconcileFolders()

        expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [] })
    })

    test('moves the active repository to the first remaining one when it vanishes', async () => {
        const { props, result } = await setup({
            repositories: [root, other],
            folderEntries: { root: [], other: [] },
            activeRepositoryId: 'root',
            existingUris: ['file:///other']
        })

        await result.current.reconcileFolders()

        expect(props.persistActiveRepository).toHaveBeenCalledWith('other')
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
