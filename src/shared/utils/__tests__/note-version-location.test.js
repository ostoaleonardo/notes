import { getVersionLocation } from '../note-version-location'

const folders = [
    { repositoryId: 'repo', path: '', rootUri: 'file:///repository' },
    { repositoryId: 'repo', path: 'Work', rootUri: 'file:///repository' },
    { repositoryId: 'repo', path: 'Work/Q1', rootUri: 'file:///repository' }
]

describe('version location', () => {
    test('points a root note at its own folder', () => {
        expect(getVersionLocation(folders, '')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repository',
            folderPath: ''
        })
    })

    test('resolves the repository root and relative path for nested folders', () => {
        expect(getVersionLocation(folders, 'Work/Q1')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repository',
            folderPath: 'Work/Q1'
        })
    })

    test('returns null for an unknown repository', () => {
        expect(getVersionLocation(folders, 'missing')).toBeNull()
    })
})
