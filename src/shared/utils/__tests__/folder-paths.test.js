import {
    buildRepositoryFolders,
    folderNameOf,
    getDescendantFolders,
    isFolderWithin,
    parentFolderPath,
    renameFolderPath
} from '../folder-paths'

const REPOSITORY = { id: 'repo', rootPath: 'file:///repo', name: 'Notes' }

const ENTRIES = [
    { path: 'Work' },
    { path: 'Work/Deep' },
    { path: 'Home' }
]

describe('folder paths', () => {
    test('splits a path into its parent and its name', () => {
        expect(parentFolderPath('Work/Deep')).toBe('Work')
        expect(parentFolderPath('Work')).toBe('')
        expect(folderNameOf('Work/Deep')).toBe('Deep')
    })

    test('knows when a path is inside another folder', () => {
        expect(isFolderWithin('Work/Deep', 'Work')).toBe(true)
        expect(isFolderWithin('Work', 'Work')).toBe(true)
        expect(isFolderWithin('Workshop', 'Work')).toBe(false)
        expect(isFolderWithin('Home', '')).toBe(true)
    })

    test('rewrites a path when its folder is renamed', () => {
        expect(renameFolderPath('Work', 'Work', 'Jobs')).toBe('Jobs')
        expect(renameFolderPath('Work/Deep', 'Work', 'Jobs')).toBe('Jobs/Deep')
        expect(renameFolderPath('Workshop', 'Work', 'Jobs')).toBe('Workshop')
    })
})

describe('repository folders', () => {
    test('puts the repository root first and derives names, parents and depth', () => {
        expect(buildRepositoryFolders(REPOSITORY, ENTRIES)).toEqual([
            {
                repositoryId: 'repo',
                path: '',
                name: 'Notes',
                rootPath: 'file:///repo',
                parentPath: null,
                depth: 0
            },
            {
                repositoryId: 'repo',
                path: 'Work',
                name: 'Work',
                rootPath: 'file:///repo',
                parentPath: '',
                depth: 1
            },
            {
                repositoryId: 'repo',
                path: 'Work/Deep',
                name: 'Deep',
                rootPath: 'file:///repo',
                parentPath: 'Work',
                depth: 2
            },
            {
                repositoryId: 'repo',
                path: 'Home',
                name: 'Home',
                rootPath: 'file:///repo',
                parentPath: '',
                depth: 1
            }
        ])
    })

    test('lists the descendants of a folder with depth relative to it', () => {
        const folders = buildRepositoryFolders(REPOSITORY, ENTRIES)

        expect(getDescendantFolders(folders, '').map(({ path, depth }) => [path, depth]))
            .toEqual([['Work', 0], ['Work/Deep', 1], ['Home', 0]])
        expect(getDescendantFolders(folders, 'Work').map(({ path, depth }) => [path, depth]))
            .toEqual([['Work/Deep', 0]])
    })
})
