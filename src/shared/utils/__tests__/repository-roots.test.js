import { locateFolder, registerRepositoryRoot } from '../repository-roots'

describe('repository roots', () => {
    test('locates a folder by its repository root and path', () => {
        registerRepositoryRoot({ id: 'repo', uri: 'file:///repo' })

        expect(locateFolder('repo/Work/Deep')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repo',
            folderPath: 'Work/Deep'
        })
    })

    test('keeps the root of every registered repository', () => {
        registerRepositoryRoot({ id: 'first', uri: 'file:///first' })
        registerRepositoryRoot({ id: 'second', uri: 'file:///second' })

        expect(locateFolder('first').rootUri).toBe('file:///first')
        expect(locateFolder('second').rootUri).toBe('file:///second')
    })
})
