import { act, renderHook } from '@testing-library/react-native'

import { useRepositoryStateFile } from '../use-repository-state-file'
import { runStateRewrite } from '@/shared/utils/repository-state-sync'

const mockStorage = {
    readState: jest.fn(),
    writeState: jest.fn()
}

jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockStorage
}))
jest.mock('../use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'repo' } })
}))
jest.mock('@/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

const FALLBACK = []
const parse = (data) => data
const serialize = (model) => model

const deferred = () => {
    let resolve
    let reject
    const promise = new Promise((done, fail) => {
        resolve = done
        reject = fail
    })

    return { promise, resolve, reject }
}

const setup = async () => {
    const hook = await renderHook(() => useRepositoryStateFile({
        file: 'pinned.json',
        fallback: FALLBACK,
        parse,
        serialize,
        readError: 'read failed',
        saveError: 'save failed'
    }))

    await act(async () => {})

    return hook
}

const flush = () => act(async () => {})

const startRewrite = async (operation = async () => 'renamed') => {
    let running

    await act(async () => {
        running = runStateRewrite(operation)
    })

    return { running }
}

beforeEach(() => {
    mockStorage.readState.mockReset()
    mockStorage.writeState.mockReset().mockResolvedValue(undefined)
})

describe('load state file', () => {
    test('exposes the model that was read from disk', async () => {
        mockStorage.readState.mockResolvedValue(['Work/a.md'])

        const { result } = await setup()

        expect(result.current.model).toEqual(['Work/a.md'])
        expect(result.current.loaded).toBe(true)
    })
})

describe('update state file', () => {
    test('writes the new model to disk', async () => {
        mockStorage.readState.mockResolvedValue(['a'])
        const { result } = await setup()

        await act(async () => result.current.update((current) => [...current, 'b']))

        expect(result.current.model).toEqual(['a', 'b'])
        expect(mockStorage.writeState).toHaveBeenCalledWith('repo', 'pinned.json', ['a', 'b'])
    })
})

describe('reload after a path rewrite', () => {
    test('reads the file again once the operation finishes', async () => {
        mockStorage.readState.mockResolvedValueOnce(['Work/a.md'])
        const { result } = await setup()

        mockStorage.readState.mockResolvedValue(['Jobs/a.md'])
        await act(async () => {
            await runStateRewrite(async () => 'renamed')
        })

        expect(result.current.model).toEqual(['Jobs/a.md'])
    })

    test('writes a change made before the reload lands over the fresh data once', async () => {
        mockStorage.readState.mockResolvedValueOnce(['Work/a.md'])
        const { result } = await setup()
        const reload = deferred()

        mockStorage.readState.mockReturnValue(reload.promise)
        const { running } = await startRewrite()

        await act(async () => result.current.update((current) => [...current, 'Jobs/new.md']))

        expect(mockStorage.writeState).not.toHaveBeenCalled()

        await act(async () => reload.resolve(['Jobs/a.md']))
        await running

        expect(result.current.model).toEqual(['Jobs/a.md', 'Jobs/new.md'])
        expect(mockStorage.writeState).toHaveBeenCalledTimes(1)
        expect(mockStorage.writeState).toHaveBeenCalledWith(
            'repo',
            'pinned.json',
            ['Jobs/a.md', 'Jobs/new.md']
        )
    })

    test('finishes only after the state files were read again', async () => {
        mockStorage.readState.mockResolvedValueOnce(['Work/a.md'])
        await setup()
        const reload = deferred()
        const finished = jest.fn()

        mockStorage.readState.mockReturnValue(reload.promise)
        const { running } = await startRewrite()
        running.then(finished)

        expect(finished).not.toHaveBeenCalled()

        await act(async () => reload.resolve(['Jobs/a.md']))
        await running

        expect(finished).toHaveBeenCalledTimes(1)
    })

    test('never writes the stale model back over the rewritten file', async () => {
        mockStorage.readState.mockResolvedValueOnce(['Work/a.md'])
        const { result } = await setup()

        mockStorage.readState.mockResolvedValue(['Jobs/a.md'])
        await act(async () => {
            await runStateRewrite(async () => 'renamed')
        })
        await flush()

        expect(result.current.model).toEqual(['Jobs/a.md'])
        expect(mockStorage.writeState).not.toHaveBeenCalled()
    })

    test('writes the in-memory model when the reload fails after a deferred change', async () => {
        mockStorage.readState.mockResolvedValueOnce(['Work/a.md'])
        const { result } = await setup()
        const reload = deferred()

        mockStorage.readState.mockReturnValue(reload.promise)
        const { running } = await startRewrite()

        await act(async () => result.current.update((current) => [...current, 'extra']))
        await act(async () => reload.reject(new Error('unreadable')))
        await running

        expect(result.current.model).toEqual(['Work/a.md', 'extra'])
        expect(mockStorage.writeState).toHaveBeenCalledWith(
            'repo',
            'pinned.json',
            ['Work/a.md', 'extra']
        )
    })

    test('resumes immediate writes after the reload has landed', async () => {
        mockStorage.readState.mockResolvedValueOnce(['a'])
        const { result } = await setup()

        mockStorage.readState.mockResolvedValue(['a'])
        await act(async () => {
            await runStateRewrite(async () => 'renamed')
        })
        await flush()

        await act(async () => result.current.update((current) => [...current, 'b']))

        expect(mockStorage.writeState).toHaveBeenCalledWith('repo', 'pinned.json', ['a', 'b'])
    })

    test('waits for a queued write before the operation starts', async () => {
        mockStorage.readState.mockResolvedValueOnce(['a'])
        const { result } = await setup()
        const write = deferred()
        const operation = jest.fn(async () => 'renamed')

        mockStorage.writeState.mockReturnValue(write.promise)
        await act(async () => result.current.update((current) => [...current, 'b']))
        const { running } = await startRewrite(operation)

        expect(operation).not.toHaveBeenCalled()

        mockStorage.readState.mockResolvedValue(['a', 'b'])
        write.resolve()
        await act(async () => {
            await running
        })

        expect(operation).toHaveBeenCalledTimes(1)
    })
})
