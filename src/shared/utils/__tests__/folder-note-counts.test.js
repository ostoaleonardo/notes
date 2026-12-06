import {
    getChildFolderCounts,
    getFolderNoteCount,
    getFolderNoteCounts,
    getRepositoryNoteCount
} from '../folder-note-counts'

describe('repository note count', () => {
    test('returns the number of markdown files in the given folder', async () => {
        const scanMarkdownFiles = async (rootUri, folderPath) => (
            rootUri === 'repo-a' && folderPath === 'Sub' ? [{ name: 'a.md' }, { name: 'b.md' }] : []
        )

        expect(await getFolderNoteCount('repo-a', 'Sub', scanMarkdownFiles)).toBe(2)
    })
})

describe('repository total note count', () => {
    const files = {
        'repo-a|': [{ name: 'a.md' }],
        'repo-a|Sub': [{ name: 'b.md' }, { name: 'c.md' }],
        'repo-a|Sub/Deep': [{ name: 'd.md' }]
    }
    const scanMarkdownFiles = async (rootUri, folderPath) => files[`${rootUri}|${folderPath}`] ?? []

    test('adds the notes of every folder to the root notes', async () => {
        const folders = [{ path: 'Sub' }, { path: 'Sub/Deep' }]

        expect(await getRepositoryNoteCount({ uri: 'repo-a' }, folders, scanMarkdownFiles)).toBe(4)
    })

    test('counts only the root notes when there are no folders', async () => {
        expect(await getRepositoryNoteCount({ uri: 'repo-a' }, [], scanMarkdownFiles)).toBe(1)
    })
})

describe('repository note counts', () => {
    test('maps each repository id to its total note count', async () => {
        const repositories = [
            { id: 'r1', uri: 'repo-a' },
            { id: 'r2', uri: 'repo-b' }
        ]
        const getFolders = (id) => (id === 'r1' ? [{ path: 'Sub' }] : [])
        const scanMarkdownFiles = async (rootUri) => (rootUri === 'repo-a' ? [{ name: 'a.md' }] : [])

        expect(await getFolderNoteCounts(repositories, getFolders, scanMarkdownFiles))
            .toEqual({ r1: 2, r2: 0 })
    })

    test('returns an empty object for no repositories', async () => {
        expect(await getFolderNoteCounts([], () => [], async () => [])).toEqual({})
    })
})

describe('child folder counts', () => {
    test('counts the direct children of each folder', () => {
        const descendants = [
            { path: 'a', parentPath: '' },
            { path: 'a/b', parentPath: 'a' },
            { path: 'a/c', parentPath: 'a' }
        ]

        expect(getChildFolderCounts(descendants)).toEqual({ a: 2 })
    })

    test('returns an empty object when there are no folders', () => {
        expect(getChildFolderCounts([])).toEqual({})
    })
})
