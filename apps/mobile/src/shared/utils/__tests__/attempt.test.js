import { attempt } from '../attempt'
import { logError } from '@notes/shared/utils/log-error'

jest.mock('@notes/shared/utils/log-error', () => ({ logError: jest.fn() }))

const failure = new Error('failed')
const fail = async () => { throw failure }

describe('attempt', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('returns the value of a task that succeeds', async () => {
        expect(await attempt(async () => 'done')).toEqual({ value: 'done' })
    })

    test('returns the error of a task that throws instead of throwing', async () => {
        expect(await attempt(fail)).toEqual({ error: failure })
    })

    test('catches a task that throws before returning a promise', async () => {
        const sync = new Error('sync')

        expect(await attempt(() => { throw sync })).toEqual({ error: sync })
    })

    test('does not log without a message', async () => {
        await attempt(fail)

        expect(logError).not.toHaveBeenCalled()
    })

    test('logs the error with the given message', async () => {
        await attempt(fail, { log: 'loading failed' })

        expect(logError).toHaveBeenCalledWith('loading failed', failure)
    })

    test('does not log an expected error', async () => {
        const expected = jest.fn(() => true)

        await attempt(fail, { log: 'loading failed', expected })

        expect(expected).toHaveBeenCalledWith(failure)
        expect(logError).not.toHaveBeenCalled()
    })

    test('does not log when the task succeeds', async () => {
        await attempt(async () => 'done', { log: 'loading failed' })

        expect(logError).not.toHaveBeenCalled()
    })
})
