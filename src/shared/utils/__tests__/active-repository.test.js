import { getActiveRepository, locateFolder, setActiveRepository } from '../active-repository'

jest.mock('repository-engine', () => ({ __esModule: true, default: {} }))

describe('active repository', () => {
    test('remembers the repository that was activated', () => {
        setActiveRepository({ id: 'repo', uri: 'file:///repo' })

        expect(getActiveRepository()).toEqual({ repositoryId: 'repo', rootUri: 'file:///repo' })
    })

    test('locates a folder by its repository root and path', () => {
        setActiveRepository({ id: 'repo', uri: 'file:///repo' })

        expect(locateFolder('repo/Work/Deep')).toEqual({
            repositoryId: 'repo',
            rootUri: 'file:///repo',
            folderPath: 'Work/Deep'
        })
    })

    test('keeps the root of a repository that is no longer active', () => {
        setActiveRepository({ id: 'first', uri: 'file:///first' })
        setActiveRepository({ id: 'second', uri: 'file:///second' })

        expect(locateFolder('first').rootUri).toBe('file:///first')
    })
})
