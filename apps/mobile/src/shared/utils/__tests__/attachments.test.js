import {
    decodeAttachmentPath,
    encodeAttachmentPath,
    findFileByTarget,
    resolveAttachmentTarget,
    sanitizeFolderName
} from '../attachments'
import RepositoryEngine from '@notes/repository-engine'

import { ATTACHMENT_LOCATIONS } from '@/shared/constants/attachments'

beforeEach(() => jest.clearAllMocks())

describe('attachment settings', () => {
    test('decodes the path through the core', () => {
        const decoded = { location: ATTACHMENT_LOCATIONS.SUBFOLDER, folderName: 'media' }
        RepositoryEngine.decodeAttachmentPath.mockReturnValue(decoded)

        expect(decodeAttachmentPath('./media')).toBe(decoded)
        expect(RepositoryEngine.decodeAttachmentPath).toHaveBeenCalledWith('./media')
    })

    test('encodes the location and folder name through the core', () => {
        RepositoryEngine.encodeAttachmentPath.mockReturnValue('./media')

        const path = encodeAttachmentPath({
            location: ATTACHMENT_LOCATIONS.SUBFOLDER,
            folderName: 'media'
        })

        expect(path).toBe('./media')
        expect(RepositoryEngine.encodeAttachmentPath).toHaveBeenCalledWith('subfolder', 'media')
    })

    test('sends an empty folder name when none is given', () => {
        encodeAttachmentPath({ location: ATTACHMENT_LOCATIONS.REPOSITORY })

        expect(RepositoryEngine.encodeAttachmentPath).toHaveBeenCalledWith('repository', '')
    })

    test('sanitizes the folder name through the core', () => {
        RepositoryEngine.sanitizeAttachmentFolder.mockReturnValue('abc')

        expect(sanitizeFolderName(' a/b:c ')).toBe('abc')
        expect(RepositoryEngine.sanitizeAttachmentFolder).toHaveBeenCalledWith(' a/b:c ')
    })

    test('resolves the target through the core', () => {
        RepositoryEngine.resolveAttachmentTarget.mockReturnValue('notes/files')

        const target = resolveAttachmentTarget(
            { location: ATTACHMENT_LOCATIONS.SUBFOLDER, folderName: 'files' },
            'notes'
        )

        expect(target).toBe('notes/files')
        expect(RepositoryEngine.resolveAttachmentTarget)
            .toHaveBeenCalledWith('subfolder', 'files', 'notes')
    })
})

describe('find file by target', () => {
    const rows = [
        { folder: '', filename: 'sample.pdf' },
        { folder: 'docs', filename: 'sample.pdf' }
    ]

    test('returns the row at the index found by the core', () => {
        RepositoryEngine.findAttachmentIndex.mockReturnValue(1)

        expect(findFileByTarget(rows, 'docs/sample.pdf')).toBe(rows[1])
        expect(RepositoryEngine.findAttachmentIndex)
            .toHaveBeenCalledWith(['', 'docs'], ['sample.pdf', 'sample.pdf'], 'docs/sample.pdf')
    })

    test('returns nothing when the core finds no file', () => {
        RepositoryEngine.findAttachmentIndex.mockReturnValue(null)

        expect(findFileByTarget(rows, 'missing.pdf')).toBeUndefined()
    })
})
