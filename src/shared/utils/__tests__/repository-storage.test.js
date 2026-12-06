import { needsPathMigration, parseRepositories } from '../repository-storage'

const pathFromTreeUri = (uri) => (uri.startsWith('content://') ? `/storage/${uri.slice(10)}` : null)

describe('parse repositories', () => {
    test('converts a stored tree uri to its path', () => {
        const stored = [{ id: 'a', uri: 'content://notes', name: 'Notes', createdAt: 1 }]

        expect(parseRepositories(stored, pathFromTreeUri)).toEqual([
            { id: 'a', rootPath: '/storage/notes', name: 'Notes', createdAt: 1 }
        ])
    })

    test('keeps the path of an already migrated repository', () => {
        const stored = [{ id: 'a', rootPath: '/storage/notes', name: 'Notes', createdAt: 1 }]

        expect(parseRepositories(stored, pathFromTreeUri)).toEqual(stored)
    })

    test('drops a repository whose location has no path', () => {
        const stored = [{ id: 'a', uri: 'https://other', name: 'Cloud', createdAt: 1 }]

        expect(parseRepositories(stored, pathFromTreeUri)).toEqual([])
    })

    test('ignores anything that is not a list of repositories', () => {
        expect(parseRepositories({ id: 'a' }, pathFromTreeUri)).toEqual([])
    })
})

describe('path migration', () => {
    test('is needed while a stored repository has no path', () => {
        expect(needsPathMigration([{ id: 'a', uri: 'content://notes' }])).toBe(true)
    })

    test('is not needed once every repository has a path', () => {
        expect(needsPathMigration([{ id: 'a', rootPath: '/storage/notes' }])).toBe(false)
    })
})
