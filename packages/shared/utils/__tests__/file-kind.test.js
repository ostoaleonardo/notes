import { getFileKind } from '../file-kind'

import { FILE_KINDS } from '@notes/shared/constants/file-types'

describe('file kind', () => {
    test('detects the kind from the extension ignoring case', () => {
        expect(getFileKind('a.PNG')).toBe(FILE_KINDS.IMAGE)
        expect(getFileKind('a.m4a')).toBe(FILE_KINDS.AUDIO)
        expect(getFileKind('a.mov')).toBe(FILE_KINDS.VIDEO)
        expect(getFileKind('a.pdf')).toBe(FILE_KINDS.PDF)
        expect(getFileKind('tags.TXT')).toBe(FILE_KINDS.TEXT)
    })

    test('returns null for unsupported files and names without extension', () => {
        expect(getFileKind('a.md')).toBeNull()
        expect(getFileKind('png')).toBeNull()
    })
})
