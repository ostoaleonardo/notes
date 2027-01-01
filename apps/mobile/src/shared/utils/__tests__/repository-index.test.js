import { createRepositoryIndexSync } from '../repository-index'
import { logError } from '@notes/shared/utils/log-error'

jest.mock('@notes/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

jest.mock('@notes/repository-engine', () => ({
    __esModule: true,
    default: {}
}))

const buildFs = () => ({
    entryInfo: jest.fn(() => ({ isDirectory: true })),
    indexRepository: jest.fn(async () => ({}))
})

const root = { repositoryId: 'root', path: '' }
const child = { repositoryId: 'root', path: 'child' }

describe('repository index sync', () => {
    beforeEach(() => {
        logError.mockClear()
    })

    test('indexes every folder in the tree in order', async () => {
        const fs = buildFs()
        const sync = createRepositoryIndexSync(fs)

        await sync([root, child])

        expect(fs.indexRepository.mock.calls).toEqual([
            ['root', ''],
            ['root', 'child']
        ])
    })

    test('skips indexing and reports no changes when the repository folder is gone', async () => {
        const fs = buildFs()
        fs.entryInfo.mockReturnValue(null)
        const sync = createRepositoryIndexSync(fs)

        const changed = await sync([root, child])

        expect(changed).toBe(false)
        expect(fs.indexRepository).not.toHaveBeenCalled()
        expect(logError).not.toHaveBeenCalled()
    })

    test('logs the failure and stops without throwing', async () => {
        const fs = buildFs()
        const failure = new Error('disk full')
        fs.indexRepository.mockRejectedValueOnce(failure)
        const sync = createRepositoryIndexSync(fs)

        await expect(sync([root, child])).resolves.toBe(true)

        expect(logError).toHaveBeenCalledWith(expect.any(String), failure)
        expect(fs.indexRepository).toHaveBeenCalledTimes(1)
    })

    test('indexes the latest tree after the running sync finishes', async () => {
        const fs = buildFs()
        let release
        fs.indexRepository.mockImplementationOnce(() => (
            new Promise((resolve) => { release = resolve })
        ))
        const sync = createRepositoryIndexSync(fs)

        const first = sync([root])
        await Promise.resolve()
        const second = sync([root])
        const third = sync([root, child])
        release({})
        await Promise.all([first, second, third])

        expect(fs.indexRepository.mock.calls).toEqual([
            ['root', ''],
            ['root', ''],
            ['root', 'child']
        ])
    })

    test('allows a new sync once the previous one finished', async () => {
        const fs = buildFs()
        const sync = createRepositoryIndexSync(fs)

        await sync([root])
        await sync([root])

        expect(fs.indexRepository).toHaveBeenCalledTimes(2)
    })

    test('reports no change when every folder is up to date', async () => {
        const fs = buildFs()
        fs.indexRepository.mockResolvedValue({ added: 0, updated: 0, removed: 0 })

        expect(await createRepositoryIndexSync(fs)([root, child])).toBe(false)
    })

    test('reports a change when any folder added, updated or removed notes', async () => {
        const fs = buildFs()
        fs.indexRepository
            .mockResolvedValueOnce({ added: 0, updated: 0, removed: 0 })
            .mockResolvedValueOnce({ added: 0, updated: 2, removed: 0 })

        expect(await createRepositoryIndexSync(fs)([root, child])).toBe(true)
    })

    test('assumes a change when the indexer returns no statistics', async () => {
        expect(await createRepositoryIndexSync(buildFs())([root])).toBe(true)
    })

    test('assumes a change after a failure', async () => {
        const fs = buildFs()
        fs.indexRepository.mockRejectedValueOnce(new Error('disk full'))

        expect(await createRepositoryIndexSync(fs)([root])).toBe(true)
    })

    test('indexes a single folder after the sync in progress', async () => {
        const fs = buildFs()
        const sync = createRepositoryIndexSync(fs)

        await Promise.all([
            sync([root]),
            sync.folder(child)
        ])

        expect(fs.indexRepository.mock.calls).toEqual([
            ['root', ''],
            ['root', 'child']
        ])
    })
})
