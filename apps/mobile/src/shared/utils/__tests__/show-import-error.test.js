import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { FileEncodingError, FileTooLargeError } from '../read-bounded-text'
import { showImportError } from '../show-import-error'

jest.mock('@/ui/snackbar/snackbar-host', () => ({ showSnackbar: jest.fn() }))

const t = (key, options) => `${key}:${options?.max ?? ''}`

beforeEach(() => {
    jest.clearAllMocks()
})

describe('import error message', () => {
    test('tells the user the maximum size when the file is too large', () => {
        showImportError(t, new FileTooLargeError(5 * 1024 * 1024))

        expect(showSnackbar).toHaveBeenCalledWith('message.import.too_large:5')
    })

    test('shows a generic message for any other error', () => {
        showImportError(t, new Error('boom'))

        expect(showSnackbar).toHaveBeenCalledWith('message.import.failed:')
    })

    test('tells the user the file is not utf-8 text', () => {
        showImportError(t, new FileEncodingError())

        expect(showSnackbar).toHaveBeenCalledWith('message.import.invalid_encoding:')
    })
})
