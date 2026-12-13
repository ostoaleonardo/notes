import {
    getStateRevision,
    runStateRewrite,
    queueStateTask,
    subscribeStateRevision
} from '../repository-state-sync'

const deferred = () => {
    let resolve
    const promise = new Promise((done) => {
        resolve = done
    })

    return { promise, resolve }
}

describe('run state rewrite', () => {
    test('returns what the operation returns', async () => {
        expect(await runStateRewrite(async () => 'renamed')).toBe('renamed')
    })

    test('raises the revision once the operation finishes', async () => {
        const before = getStateRevision()

        await runStateRewrite(async () => 'done')

        expect(getStateRevision()).toBe(before + 1)
    })

    test('raises the revision even when the operation fails', async () => {
        const before = getStateRevision()

        await expect(runStateRewrite(async () => {
            throw new Error('refused')
        })).rejects.toThrow('refused')

        expect(getStateRevision()).toBe(before + 1)
    })

    test('does not start the operation before the queued state tasks settle', async () => {
        const write = deferred()
        const operation = jest.fn(async () => 'done')

        queueStateTask(() => write.promise)
        const running = runStateRewrite(operation)
        await Promise.resolve()

        expect(operation).not.toHaveBeenCalled()

        write.resolve()
        await running

        expect(operation).toHaveBeenCalledTimes(1)
    })

    test('still runs the operation when a queued state task failed', async () => {
        const operation = jest.fn(async () => 'done')

        const failed = queueStateTask(() => Promise.reject(new Error('write failed')))
        await expect(failed).rejects.toThrow('write failed')
        await runStateRewrite(operation)

        expect(operation).toHaveBeenCalledTimes(1)
    })

    test('notifies the subscribers after the operation and stops after unsubscribing', async () => {
        const listener = jest.fn()
        const unsubscribe = subscribeStateRevision(listener)

        await runStateRewrite(async () => 'done')
        unsubscribe()
        await runStateRewrite(async () => 'done')

        expect(listener).toHaveBeenCalledTimes(1)
    })
})
