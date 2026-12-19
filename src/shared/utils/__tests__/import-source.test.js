import * as DocumentPicker from 'expo-document-picker'

import { MAX_IMPORT_BYTES } from '@/shared/constants/import-limits'

import { isIntentImportable, pickImportFile, readImportFile } from '../import-source'

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }))
jest.mock('expo-file-system', () => ({
    File: jest.fn().mockImplementation((uri) => ({
        name: uri.split('/').pop(),
        size: global.__mockFileSize,
        text: jest.fn(async () => 'body')
    }))
}))

beforeEach(() => {
    global.__mockFileSize = undefined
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
        global.__mockFileSize = MAX_IMPORT_BYTES

        expect(await readImportFile('file:///cache/Note.md')).toEqual({ name: 'Note.md', text: 'body' })
    })

    test('returns the text when the size is unknown', async () => {
        expect((await readImportFile('file:///cache/Note.md')).text).toBe('body')
    })

    test('rejects a file above the limit', async () => {
        global.__mockFileSize = MAX_IMPORT_BYTES + 1

        await expect(readImportFile('file:///cache/Big.md')).rejects.toThrow('too large')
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
