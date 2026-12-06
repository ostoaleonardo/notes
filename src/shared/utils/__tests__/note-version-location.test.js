import { getVersionLocation } from '../note-version-location'

const folders = [
    { repositoryId: 'repo', path: '', uri: 'file:///repository' },
    { repositoryId: 'repo', path: 'Work', uri: 'file:///repository/Work' },
    { repositoryId: 'repo', path: 'Work/Q1', uri: 'file:///repository/Work/Q1' }
]

describe('version location', () => {
    test('points a root note at its own folder', () => {
        expect(getVersionLocation(folders, '')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repository',
            folderUri: 'file:///repository',
            folderPath: ''
        })
    })

    test('resolves the repository root and relative path for nested folders', () => {
        expect(getVersionLocation(folders, 'Work/Q1')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repository',
            folderUri: 'file:///repository/Work/Q1',
            folderPath: 'Work/Q1'
        })
    })

    test('returns null for an unknown repository', () => {
        expect(getVersionLocation(folders, 'missing')).toBeNull()
    })
})
