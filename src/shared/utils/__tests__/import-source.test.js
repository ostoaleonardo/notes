import * as DocumentPicker from 'expo-document-picker'

import { MAX_IMPORT_BYTES } from '@/shared/constants/import-limits'

import {
    ImportTooLargeError,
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
    test('returns the name and text of a file within the limit', async () => {
        global.__mockFile.handle = handleOf(bytesOf(4))

        expect(await readImportFile('file:///cache/Note.md')).toEqual({ name: 'Note.md', text: 'aaaa' })
    })

    test('accepts a file of exactly the limit', async () => {
        global.__mockFile.handle = handleOf(bytesOf(MAX_IMPORT_BYTES))

        expect((await readImportFile('file:///cache/Edge.md')).text).toHaveLength(MAX_IMPORT_BYTES)
    })

    test('rejects a file one byte over the limit even when its reported size is zero', async () => {
        global.__mockFile.size = 0
        global.__mockFile.handle = handleOf(bytesOf(MAX_IMPORT_BYTES + 1))

        await expect(readImportFile('file:///cache/Big.md')).rejects.toBeInstanceOf(ImportTooLargeError)
    })

    test('reads at most one byte past the limit', async () => {
        const handle = handleOf(bytesOf(MAX_IMPORT_BYTES + 10))
        global.__mockFile.handle = handle

        await readImportFile('file:///cache/Big.md').catch(() => null)

        expect(handle.readBytes).toHaveBeenCalledWith(MAX_IMPORT_BYTES + 1)
    })

    test('closes the handle after reading', async () => {
        const handle = handleOf(bytesOf(4))
        global.__mockFile.handle = handle

        await readImportFile('file:///cache/Note.md')

        expect(handle.close).toHaveBeenCalled()
    })

    test('uses the reported size when the provider has no random access', async () => {
        global.__mockFile.size = MAX_IMPORT_BYTES + 1

        await expect(readImportFile('file:///cache/Big.md')).rejects.toBeInstanceOf(ImportTooLargeError)
    })

    test('reads the whole file when the provider has no random access and fits', async () => {
        global.__mockFile.size = 4

        expect((await readImportFile('file:///cache/Note.md')).text).toBe('aaaa')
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
