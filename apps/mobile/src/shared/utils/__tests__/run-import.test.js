import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { runImport } from '../run-import'

jest.mock('@/ui/snackbar/snackbar-host', () => ({ showSnackbar: jest.fn() }))
jest.mock('@notes/shared/utils/log-error', () => ({ logError: jest.fn() }))

const t = (key) => key

beforeEach(() => {
    jest.clearAllMocks()
})

describe('run import', () => {
    test('returns the value of a successful task without a message', async () => {
        const result = await runImport(async () => 'done', t)

        expect(result).toEqual({ value: 'done' })
        expect(showSnackbar).not.toHaveBeenCalled()
    })

    test('shows the failure message and returns the error', async () => {
        const result = await runImport(async () => {
            throw new Error('boom')
        }, t)

        expect(result.error).toBeInstanceOf(Error)
        expect(showSnackbar).toHaveBeenCalledWith('message.import.failed')
    })
})
