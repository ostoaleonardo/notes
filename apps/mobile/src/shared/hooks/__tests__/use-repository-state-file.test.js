import { act, renderHook } from '@testing-library/react-native'

import { useRepositoryStateFile } from '../use-repository-state-file'
import { runStateRewrite } from '@/shared/utils/repository-state-sync'

const mockStorage = {
    readState: jest.fn(),
    updateState: jest.fn()
}

jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockStorage
}))
jest.mock('../use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'repo' } })
}))
jest.mock('@notes/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

const register = (path) => ({ type: 'register', path })

const document = (...recents) => ({ active: recents[0] ?? '', recents })

const deferred = () => {
    let resolve
    const promise = new Promise((done) => {
        resolve = done
    })

    return { promise, resolve }
}

const setup = async () => {
    const hook = await renderHook(() => useRepositoryStateFile({
        file: 'recents.json',
        readError: 'read failed',
        saveError: 'save failed'
    }))

    await act(async () => {})

    return hook
}

beforeEach(() => {
    mockStorage.readState.mockReset().mockResolvedValue(document('a.md'))
    mockStorage.updateState.mockReset().mockResolvedValue(document('b.md', 'a.md'))
})

describe('load state file', () => {
    test('exposes the document that was read from disk', async () => {
        const { result } = await setup()

        expect(result.current.model).toEqual(document('a.md'))
        expect(result.current.loaded).toBe(true)
    })

    test('counts as loaded when the file cannot be read', async () => {
        mockStorage.readState.mockRejectedValue(new Error('unreadable'))

        const { result } = await setup()

        expect(result.current.model).toEqual(document())
        expect(result.current.loaded).toBe(true)
    })
})

describe('update state file', () => {
    test('shows the change before the disk answers', async () => {
        const write = deferred()
        mockStorage.updateState.mockReturnValue(write.promise)
        const { result } = await setup()

        await act(async () => result.current.update(register('b.md')))

        expect(result.current.model).toEqual(document('b.md', 'a.md'))
        expect(mockStorage.updateState).toHaveBeenCalledWith(
            'repo',
            'recents.json',
            register('b.md')
        )

        await act(async () => write.resolve(document('b.md', 'a.md')))
    })

    test('takes the document the disk returns', async () => {
        mockStorage.updateState.mockResolvedValue(document('b.md', 'a.md', 'other.md'))
        const { result } = await setup()

        await act(async () => result.current.update(register('b.md')))

        expect(result.current.model).toEqual(document('b.md', 'a.md', 'other.md'))
    })
})

describe('reload after a path rewrite', () => {
    test('reads the file again once the operation finishes', async () => {
        const { result } = await setup()

        mockStorage.readState.mockResolvedValue(document('Jobs/a.md'))
        await act(async () => {
            await runStateRewrite(async () => 'renamed')
        })

        expect(result.current.model).toEqual(document('Jobs/a.md'))
        expect(mockStorage.updateState).not.toHaveBeenCalled()
    })

    test('finishes only after the state files were read again', async () => {
        await setup()
        const reload = deferred()
        const finished = jest.fn()
        let running

        mockStorage.readState.mockReturnValue(reload.promise)
        await act(async () => {
            running = runStateRewrite(async () => 'renamed')
        })
        running.then(finished)

        expect(finished).not.toHaveBeenCalled()

        await act(async () => reload.resolve(document('Jobs/a.md')))
        await running

        expect(finished).toHaveBeenCalledTimes(1)
    })

    test('writes a change made during the operation after it', async () => {
        const { result } = await setup()
        const rewrite = deferred()
        let running

        await act(async () => {
            running = runStateRewrite(() => rewrite.promise)
        })
        await act(async () => result.current.update(register('b.md')))

        expect(mockStorage.updateState).not.toHaveBeenCalled()

        mockStorage.readState.mockResolvedValue(document('b.md', 'a.md'))
        await act(async () => {
            rewrite.resolve()
            await running
        })

        expect(mockStorage.updateState).toHaveBeenCalledTimes(1)
        expect(result.current.model).toEqual(document('b.md', 'a.md'))
    })

    test('waits for a queued write before the operation starts', async () => {
        const write = deferred()
        const operation = jest.fn(async () => 'renamed')
        const { result } = await setup()
        let running

        mockStorage.updateState.mockReturnValue(write.promise)
        await act(async () => result.current.update(register('b.md')))
        await act(async () => {
            running = runStateRewrite(operation)
        })

        expect(operation).not.toHaveBeenCalled()

        await act(async () => {
            write.resolve(document('b.md', 'a.md'))
            await running
        })

        expect(operation).toHaveBeenCalledTimes(1)
    })
})
