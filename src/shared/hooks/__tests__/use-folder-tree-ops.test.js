import { renderHook } from '@testing-library/react-native'

import { useFolderTreeOps } from '../use-folder-tree-ops'
import { setBundledContent } from '@/shared/utils/bundled-content'
import { DEFAULT_TEMPLATE_FILES } from '@/shared/constants/default-templates'

let mockUuidCount = 0

beforeAll(() => {
    setBundledContent({
        welcome: {},
        templates: {
            en: Object.fromEntries(
                Object.keys(DEFAULT_TEMPLATE_FILES).map((key) => [key.toLowerCase(), `## ${key}`])
            )
        }
    })
})

jest.mock('expo-crypto', () => ({
    randomUUID: () => `uuid-${++mockUuidCount}`
}))

const dir = (name, uri = `file:///${name}`) => ({ name, uri })

const makeFileStorage = ({ existing = [], subdirectories = {} } = {}) => ({
    fileExists: jest.fn((_uri, name) => existing.includes(name)),
    scanSubdirectories: jest.fn(async (rootUri, folderPath) => {
        const entry = subdirectories[`${rootUri}|${folderPath}`]
        if (entry instanceof Error) throw entry
        return entry || []
    }),
    writeNoteFile: jest.fn(),
    getOrCreateTemplatesFolder: jest.fn((uri) => ({ uri: `${uri}/templates` }))
})

const setup = async (storageOptions = {}) => {
    const fileStorage = makeFileStorage(storageOptions)
    const hook = await renderHook(() => useFolderTreeOps({ fileStorage }))
    return { fileStorage, ...hook }
}

describe('repository tree ops', () => {
    beforeEach(() => {
        mockUuidCount = 0
    })

    describe('seed templates', () => {
        test('writes every default template to an empty folder', async () => {
            const { result, fileStorage } = await setup()

            result.current.seedTemplates('file:///repo/templates')

            const written = fileStorage.writeNoteFile.mock.calls.map((call) => call[1])
            expect(written.sort()).toEqual(Object.values(DEFAULT_TEMPLATE_FILES).sort())
        })

        test('skips templates that already exist', async () => {
            const { result, fileStorage } = await setup({
                existing: [DEFAULT_TEMPLATE_FILES.JOURNAL]
            })

            result.current.seedTemplates('file:///repo/templates')

            const written = fileStorage.writeNoteFile.mock.calls.map((call) => call[1])
            expect(written).not.toContain(DEFAULT_TEMPLATE_FILES.JOURNAL)
            expect(written).toHaveLength(Object.values(DEFAULT_TEMPLATE_FILES).length - 1)
        })
    })

    describe('build repository', () => {
        test('creates a repository with a generated id and a seeded templates folder', async () => {
            const { result, fileStorage } = await setup()

            const repository = result.current.buildRepository(dir('notes'))

            expect(repository).toMatchObject({
                id: 'uuid-1',
                uri: 'file:///notes',
                name: 'notes'
            })
            expect(typeof repository.createdAt).toBe('number')
            expect(fileStorage.writeNoteFile).toHaveBeenCalled()
        })

        test('skips the templates folder when seeding is disabled', async () => {
            const { result, fileStorage } = await setup()

            result.current.buildRepository(dir('sub'), false)

            expect(fileStorage.getOrCreateTemplatesFolder).not.toHaveBeenCalled()
        })
    })

    describe('scan folder entries', () => {
        test('flattens nested subdirectories into paths with their uris', async () => {
            const { result } = await setup({
                subdirectories: {
                    'file:///root|': [dir('a')],
                    'file:///root|a': [dir('b')]
                }
            })

            const entries = await result.current.scanFolderEntries('file:///root')

            expect(entries).toEqual([
                { path: 'a', uri: 'file:///a' },
                { path: 'a/b', uri: 'file:///b' }
            ])
        })

        test('returns nothing for a repository without subdirectories', async () => {
            const { result } = await setup()

            expect(await result.current.scanFolderEntries('file:///root')).toEqual([])
        })
    })
})
