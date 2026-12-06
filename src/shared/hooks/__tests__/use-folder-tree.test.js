import { renderHook } from '@testing-library/react-native'

import { useFolderTree } from '../use-folder-tree'

const root = { id: 'root', uri: 'file:///root', name: 'Root' }
const other = { id: 'other', uri: 'file:///other', name: 'Other' }

const folderEntries = {
    root: [
        { path: 'Work', uri: 'file:///root/Work' },
        { path: 'Work/Deep', uri: 'file:///root/Work/Deep' },
        { path: 'Home', uri: 'file:///root/Home' }
    ],
    other: [{ path: 'Misc', uri: 'file:///other/Misc' }]
}

const setup = (activeRepository = null) => renderHook(() => (
    useFolderTree({ repositories: [root, other], activeRepository, folderEntries })
))

describe('repository folders', () => {
    test('has no folders without an active repository', async () => {
        const { result } = await setup()

        expect(result.current.folders).toEqual([])
    })

    test('derives the folders of the active repository with the root first', async () => {
        const { result } = await setup(root)

        expect(result.current.folders.map(({ path, name, depth }) => [path, name, depth])).toEqual([
            ['', 'Root', 0],
            ['Work', 'Work', 1],
            ['Work/Deep', 'Deep', 2],
            ['Home', 'Home', 1]
        ])
    })

    test('lists the folders of any repository below its root', async () => {
        const { result } = await setup(root)

        const folders = result.current.getRepositoryFolders('root')

        expect(folders.map(({ path, depth }) => [path, depth])).toEqual([
            ['Work', 0],
            ['Work/Deep', 1],
            ['Home', 0]
        ])
    })

    test('lists no folders for an unknown repository', async () => {
        const { result } = await setup(root)

        expect(result.current.getRepositoryFolders('missing')).toEqual([])
    })
})
