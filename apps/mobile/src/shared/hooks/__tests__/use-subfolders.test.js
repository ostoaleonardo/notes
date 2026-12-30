import { renderHook } from '@testing-library/react-native'

import { useSubfolders } from '../use-subfolders'
import { makeProps } from '../__fixtures__/repository-props'
import { REPOSITORY_RESULTS } from '@/shared/constants/repository-results'

const setup = async (overrides) => {
    const props = makeProps(overrides)
    const { result } = await renderHook(() => useSubfolders(props))
    return { props, api: result.current }
}

describe('subfolders', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        console.warn.mockRestore()
    })

    describe('add subfolder', () => {
        test('creates a sanitized subfolder under the parent and stores its path', async () => {
            const { props, api } = await setup({ pro: true })

            const result = await api.addSubfolder('child', 'a/b')

            expect(props.fileStorage.createFolder)
                .toHaveBeenCalledWith('root', 'child/a b')
            expect(result).toEqual({
                path: 'child/a b',
                name: 'a b'
            })
            const stored = props.persistFolderEntries.mock.calls[0][0]
            expect(stored.root.map((entry) => entry.path)).toContain('child/a b')
        })

        test('requires pro past the free subfolder limit', async () => {
            const { props, api } = await setup()

            const result = await api.addSubfolder('', 'Second')

            expect(result).toBe(REPOSITORY_RESULTS.PRO_REQUIRED)
            expect(props.fileStorage.createFolder).not.toHaveBeenCalled()
        })

        test('allows a free subfolder when the root has none', async () => {
            const { api } = await setup({
                folders: [{ repositoryId: 'root', path: '', parentPath: null }]
            })

            const result = await api.addSubfolder('', 'First')

            expect(result.path).toBe('First')
        })

        test('requires pro for nested subfolders', async () => {
            const { api } = await setup()

            expect(await api.addSubfolder('child', 'Nested')).toBe(REPOSITORY_RESULTS.PRO_REQUIRED)
        })

        test('returns null when the parent does not exist for pro users', async () => {
            const { api } = await setup({ pro: true })

            expect(await api.addSubfolder('missing', 'Name')).toBeNull()
        })
    })

    describe('ensure subfolders', () => {
        test('creates every missing level and stores them once', async () => {
            const { props, api } = await setup({ pro: true })

            const path = await api.ensureSubfolders('child', ['2026', '12'])

            expect(path).toBe('child/2026/12')
            expect(props.fileStorage.createFolder.mock.calls).toEqual([
                ['root', 'child/2026'],
                ['root', 'child/2026/12']
            ])
            const stored = props.persistFolderEntries.mock.calls[0][0]
            expect(stored.root.map((entry) => entry.path)).toEqual(
                expect.arrayContaining(['child/2026', 'child/2026/12'])
            )
            expect(props.persistFolderEntries).toHaveBeenCalledTimes(1)
        })

        test('does not create what already exists', async () => {
            const { props, api } = await setup({ pro: true })

            const path = await api.ensureSubfolders('', ['child'])

            expect(path).toBe('child')
            expect(props.fileStorage.createFolder).not.toHaveBeenCalled()
            expect(props.persistFolderEntries).not.toHaveBeenCalled()
        })

        test('stops at the last folder it may create without pro', async () => {
            const { props, api } = await setup()

            const path = await api.ensureSubfolders('child', ['2026', '12'])

            expect(path).toBe('child')
            expect(props.fileStorage.createFolder).not.toHaveBeenCalled()
        })

        test('stores the folders it created when a later level fails', async () => {
            const { props, api } = await setup({ pro: true })
            props.fileStorage.createFolder
                .mockImplementationOnce(() => {})
                .mockImplementationOnce(() => {
                    throw new Error('disk full')
                })

            await expect(api.ensureSubfolders('child', ['2026', '12'])).rejects.toThrow('disk full')

            const stored = props.persistFolderEntries.mock.calls[0][0]
            expect(stored.root.map((entry) => entry.path)).toContain('child/2026')
            expect(stored.root.map((entry) => entry.path)).not.toContain('child/2026/12')
        })

        test('returns the base path when the base folder is unknown', async () => {
            const { api } = await setup({ pro: true })

            expect(await api.ensureSubfolders('missing', ['2026'])).toBe('missing')
        })
    })

    describe('rename folder', () => {
        test('returns null for an unknown folder', async () => {
            const { api } = await setup()

            expect(await api.renameFolder('missing', 'Name')).toBeNull()
        })

        test('renames the folder on disk and rescans the repository', async () => {
            const { props, api } = await setup()
            props.scanFolderEntries.mockResolvedValue([{ path: 'New' }])

            const result = await api.renameFolder('child', 'New')

            expect(props.fileStorage.renameFolder).toHaveBeenCalledWith({
                repositoryId: 'root',
                folderPath: 'child',
                newName: 'New'
            })
            expect(result).toEqual({
                path: 'New',
                name: 'New',
                parentPath: ''
            })
            expect(props.persistFolderEntries.mock.calls[0][0].root)
                .toEqual([{ path: 'New' }])
        })

        test('returns error when the folder rename fails', async () => {
            const { props, api } = await setup()
            props.fileStorage.renameFolder.mockRejectedValue(new Error('exists'))

            const result = await api.renameFolder('child', 'New')

            expect(result).toBe(REPOSITORY_RESULTS.ERROR)
            expect(props.persistFolderEntries).not.toHaveBeenCalled()
            expect(props.busyRef.current).toBe(false)
        })
    })
})
