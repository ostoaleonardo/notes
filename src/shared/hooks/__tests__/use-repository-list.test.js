import { renderHook } from '@testing-library/react-native'
import { pickRepositoryDirectory } from '@/shared/utils/repository-picker'

import { useRepositoryList } from '../use-repository-list'
import { makeProps, repository } from '../__fixtures__/repository-props'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'
import { PICKER_ERROR_CODES } from '@/shared/constants/picker-errors'

jest.mock('@/shared/utils/repository-picker', () => ({
    pickRepositoryDirectory: jest.fn()
}))

const setup = async (overrides) => {
    const props = makeProps(overrides)
    const { result } = await renderHook(() => useRepositoryList(props))
    return { props, api: result.current }
}

describe('repository list', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        console.warn.mockRestore()
    })

    describe('add repository', () => {
        const picked = { rootPath: '/picked', name: 'picked' }

        test('persists the repository with its scanned folder paths', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { props, api } = await setup({ repositories: [], folderEntries: {} })
            props.scanFolderEntries.mockResolvedValue([{ path: 'sub', uri: '/picked/sub' }])

            const result = await api.addRepository()

            expect(props.persistRepositories.mock.calls[0][0].map((item) => item.id)).toEqual(['built'])
            expect(props.persistFolderEntries).toHaveBeenCalledWith({
                built: [{ path: 'sub', uri: '/picked/sub' }]
            })
            expect(result.id).toBe('built')
        })

        test('activates the repository when none is active', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { props, api } = await setup({
                repositories: [],
                folderEntries: {},
                activeRepositoryId: ''
            })

            await api.addRepository()

            expect(props.persistActiveRepository).toHaveBeenCalledWith('built')
        })

        test('keeps the current active repository', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { props, api } = await setup()

            await api.addRepository()

            expect(props.persistActiveRepository).not.toHaveBeenCalled()
        })

        test('returns duplicate when the repository is already tracked', async () => {
            pickRepositoryDirectory.mockResolvedValue({ rootPath: repository.rootPath, name: 'root' })
            const { props, api } = await setup()

            const result = await api.addRepository()

            expect(result).toBe(REPOSITORY_RESULTS.DUPLICATE)
            expect(props.persistRepositories).not.toHaveBeenCalled()
        })

        test('tells the caller once a folder was picked', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { api } = await setup()
            const onPicked = jest.fn()

            await api.addRepository(onPicked)

            expect(onPicked).toHaveBeenCalledTimes(1)
        })

        test('does not tell the caller when the picker is cancelled', async () => {
            pickRepositoryDirectory.mockRejectedValue({ code: PICKER_ERROR_CODES.CANCELLED })
            const { api } = await setup()
            const onPicked = jest.fn()

            await api.addRepository(onPicked)

            expect(onPicked).not.toHaveBeenCalled()
        })

        test('returns null when the picker is cancelled', async () => {
            pickRepositoryDirectory.mockRejectedValue({ code: PICKER_ERROR_CODES.CANCELLED })
            const { api } = await setup()

            expect(await api.addRepository()).toBeNull()
        })

        test('returns unsupported when the location is not on device storage', async () => {
            pickRepositoryDirectory.mockRejectedValue({
                code: PICKER_ERROR_CODES.UNSUPPORTED_LOCATION
            })
            const { api } = await setup()

            expect(await api.addRepository()).toBe(REPOSITORY_RESULTS.UNSUPPORTED)
        })

        test('returns error when picking fails', async () => {
            pickRepositoryDirectory.mockRejectedValue(new Error('boom'))
            const { api } = await setup()

            expect(await api.addRepository()).toBe(REPOSITORY_RESULTS.ERROR)
        })

        test('marks the welcome note as pending when one is seeded', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { props, api } = await setup()
            props.seedWelcomeNote.mockResolvedValue('Welcome.md')

            const result = await api.addRepository()

            expect(props.setPendingWelcomeNoteId).toHaveBeenCalledWith('Welcome.md')
            expect(result.welcomeNotePath).toBe('Welcome.md')
        })

        test('releases the busy flag when it finishes', async () => {
            pickRepositoryDirectory.mockResolvedValue(picked)
            const { props, api } = await setup()

            await api.addRepository()

            expect(props.busyRef.current).toBe(false)
        })
    })

    describe('pending welcome note', () => {
        test('clears the pending welcome note id', async () => {
            const { props, api } = await setup()

            api.clearPendingWelcomeNote()

            expect(props.setPendingWelcomeNoteId).toHaveBeenCalledWith(null)
        })
    })

    describe('rename repository', () => {
        test('renames the directory on disk and stores its new path and name', async () => {
            const { props, api } = await setup()

            const renamed = await api.renameRepository('root', 'Renamed')

            expect(props.fileStorage.renameRepositoryDirectory).toHaveBeenCalledWith('root', 'Renamed')
            expect(renamed).toMatchObject({ rootPath: '/parent/Renamed', name: 'Renamed' })
            expect(props.persistRepositories.mock.calls[0][0].map((item) => item.name))
                .toEqual(['Renamed', 'other'])
        })

        test('only changes the name of a repository that is a storage root', async () => {
            const { props, api } = await setup()
            props.fileStorage.isStorageRoot.mockReturnValue(true)

            const renamed = await api.renameRepository('root', 'Renamed')

            expect(props.fileStorage.renameRepositoryDirectory).not.toHaveBeenCalled()
            expect(renamed).toMatchObject({ rootPath: '/root', name: 'Renamed' })
        })

        test('does nothing when the name is unchanged', async () => {
            const { props, api } = await setup()

            await api.renameRepository('root', 'root')

            expect(props.fileStorage.renameRepositoryDirectory).not.toHaveBeenCalled()
            expect(props.persistRepositories).not.toHaveBeenCalled()
        })

        test('returns an error and keeps the state when the directory cannot be renamed', async () => {
            const { props, api } = await setup()
            props.fileStorage.renameRepositoryDirectory.mockRejectedValueOnce(new Error('exists'))

            const result = await api.renameRepository('root', 'Renamed')

            expect(result).toBe(REPOSITORY_RESULTS.ERROR)
            expect(props.persistRepositories).not.toHaveBeenCalled()
        })

        test('moves the directory back when the new path cannot be saved', async () => {
            const { props, api } = await setup()
            props.persistRepositories.mockRejectedValueOnce(new Error('disk full'))

            const result = await api.renameRepository('root', 'Renamed')

            expect(result).toBe(REPOSITORY_RESULTS.ERROR)
            expect(props.fileStorage.renameRepositoryDirectory).toHaveBeenLastCalledWith('root', 'root')
        })

        test('returns null for an unknown repository', async () => {
            const { props, api } = await setup()

            expect(await api.renameRepository('missing', 'Name')).toBeNull()
            expect(props.persistRepositories).not.toHaveBeenCalled()
        })
    })

    describe('forget repository', () => {
        test('removes the repository and its folder paths without touching the device', async () => {
            const { props, api } = await setup()

            await api.forgetRepository('root')

            expect(props.persistRepositories.mock.calls[0][0].map((item) => item.id)).toEqual(['other'])
            expect(props.persistFolderEntries).toHaveBeenCalledWith({ other: [] })
            expect(props.fileStorage.deleteFolder).not.toHaveBeenCalled()
        })

        test('drops the index of the repository', async () => {
            const { props, api } = await setup()

            await api.forgetRepository('root')

            expect(props.fileStorage.deleteFolderIndex).toHaveBeenCalledWith('root', '')
        })

        test('moves the active repository to the first remaining one', async () => {
            const { props, api } = await setup()

            await api.forgetRepository('root')

            expect(props.persistActiveRepository).toHaveBeenCalledWith('other')
        })

        test('ignores an unknown repository', async () => {
            const { props, api } = await setup()

            await api.forgetRepository('missing')

            expect(props.persistRepositories).not.toHaveBeenCalled()
        })
    })

    describe('delete repository', () => {
        test('refuses to delete the active repository', async () => {
            const { props, api } = await setup()

            const result = await api.deleteRepository('root')

            expect(result).toBe(REPOSITORY_RESULTS.ACTIVE)
            expect(props.fileStorage.deleteFolder).not.toHaveBeenCalled()
        })

        test('deletes the directory of another repository and forgets it', async () => {
            const { props, api } = await setup()

            const result = await api.deleteRepository('other')

            expect(props.fileStorage.deleteFolder).toHaveBeenCalledWith('other', '')
            expect(props.persistRepositories.mock.calls[0][0].map((item) => item.id)).toEqual(['root'])
            expect(result.id).toBe('other')
        })

        test('returns null for an unknown repository', async () => {
            const { api } = await setup()

            expect(await api.deleteRepository('missing')).toBeNull()
        })
    })

    describe('delete folder', () => {
        test('deletes a folder together with its versions and drops its index', async () => {
            const { props, api } = await setup()

            const result = await api.deleteFolder('child')

            expect(props.fileStorage.removeFolder).toHaveBeenCalledWith({
                repositoryId: 'root',
                folderPath: 'child',
                dropVersions: true
            })
            expect(props.persistFolderEntries).toHaveBeenCalledWith({ root: [], other: [] })
            expect(props.fileStorage.deleteFolderIndex).toHaveBeenCalledWith('root', 'child')
            expect(props.fileStorage.deleteFolderIndex).toHaveBeenCalledWith('root', 'child/grand')
            expect(result.path).toBe('child')
        })

        test('keeps the folders when the removal fails', async () => {
            const { props, api } = await setup()
            props.fileStorage.removeFolder.mockRejectedValue(new Error('denied'))

            const result = await api.deleteFolder('child')

            expect(result).toBe(REPOSITORY_RESULTS.ERROR)
            expect(props.persistFolderEntries).not.toHaveBeenCalled()
        })

        test('returns null for an unknown folder', async () => {
            const { api } = await setup()

            expect(await api.deleteFolder('missing')).toBeNull()
        })
    })

    describe('set active repository', () => {
        test('persists the chosen repository id', async () => {
            const { props, api } = await setup()

            api.setActiveRepository('other')

            expect(props.persistActiveRepository).toHaveBeenCalledWith('other')
        })
    })
})
