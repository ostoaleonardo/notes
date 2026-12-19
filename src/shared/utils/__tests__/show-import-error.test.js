import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { ImportTooLargeError } from '../import-source'
import { showImportError } from '../show-import-error'

jest.mock('@/ui/snackbar/snackbar-host', () => ({ showSnackbar: jest.fn() }))
jest.mock('expo-document-picker', () => ({}))
jest.mock('expo-file-system', () => ({ File: jest.fn() }))

const t = (key, options) => `${key}:${options?.max ?? ''}`

beforeEach(() => {
    jest.clearAllMocks()
})

describe('import error message', () => {
    test('tells the user the maximum size when the file is too large', () => {
        showImportError(t, new ImportTooLargeError(10))

        expect(showSnackbar).toHaveBeenCalledWith('message.import.too_large:5')
    })

    test('shows a generic message for any other error', () => {
        showImportError(t, new Error('boom'))

        expect(showSnackbar).toHaveBeenCalledWith('message.import.failed:')
    })
})
