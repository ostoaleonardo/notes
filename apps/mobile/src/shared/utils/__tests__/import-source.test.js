import * as DocumentPicker from 'expo-document-picker'

import { MAX_IMPORT_BYTES } from '@/shared/constants/import-limits'

import { FileTooLargeError } from '../read-bounded-text'
import {
    isIntentImportable,
    pickImportFile,
    readImportFile
} from '../import-source'

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }))
jest.mock('expo-file-system', () => ({
    File: jest.fn().mockImplementation((uri) => ({
        name: uri.split('/').pop(),
        size: global.__mockFile.size,
        open: jest.fn(() => {
            if (!global.__mockFile.handle) throw new Error('no random access')
            return global.__mockFile.handle
        }),
        bytes: jest.fn(async () => global.__mockFile.bytes)
    }))
}))

const bytesOf = (length) => new Uint8Array(length).fill(97)

const handleOf = (bytes) => ({
    readBytes: jest.fn(async (length) => bytes.slice(0, length)),
    close: jest.fn()
})

beforeEach(() => {
    global.__mockFile = { size: undefined, handle: null, bytes: bytesOf(4) }
    jest.clearAllMocks()
})

describe('intent import scheme', () => {
    test('accepts a content uri', () => {
        expect(isIntentImportable('content://provider/Note.md')).toBe(true)
    })

    test('rejects a file uri', () => {
        expect(isIntentImportable('file:///data/data/app/databases/storage')).toBe(false)
    })

    test('rejects a missing url', () => {
        expect(isIntentImportable(null)).toBe(false)
    })
})

describe('read import file', () => {
    test('returns the name and the text of the file', async () => {
        global.__mockFile.handle = handleOf(bytesOf(4))

        expect(await readImportFile('file:///cache/Note.md')).toEqual({ name: 'Note.md', text: 'aaaa' })
    })

    test('rejects a file above the import limit', async () => {
        global.__mockFile.handle = handleOf(bytesOf(MAX_IMPORT_BYTES + 1))

        await expect(readImportFile('file:///cache/Big.md')).rejects.toBeInstanceOf(FileTooLargeError)
    })
})

describe('pick import file', () => {
    test('returns the first picked asset', async () => {
        DocumentPicker.getDocumentAsync.mockResolvedValue({
            canceled: false,
            assets: [{ uri: 'file:///cache/Note.md', name: 'Note.md' }]
        })

        expect(await pickImportFile()).toEqual({ uri: 'file:///cache/Note.md', name: 'Note.md' })
    })

    test('returns nothing when the picker is cancelled', async () => {
        DocumentPicker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null })

        expect(await pickImportFile()).toBeNull()
    })
})
