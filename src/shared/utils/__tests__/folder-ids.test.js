import {
    buildFolderId,
    folderPathOf,
    normalizeFolderIds,
    reidentifyFolders
} from '../folder-ids'

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }))

describe('build folder id', () => {
    test('uses a random id for a repository root', () => {
        expect(buildFolderId(null, 'Vault')).toBe('uuid')
    })

    test('derives a subfolder id from its parent and name', () => {
        expect(buildFolderId('uuid', 'Work')).toBe('uuid/Work')
        expect(buildFolderId('uuid/Work', 'Plans')).toBe('uuid/Work/Plans')
    })
})

describe('folder path of an id', () => {
    test('is empty for a repository root', () => {
        expect(folderPathOf('uuid')).toBe('')
    })

    test('is the path below the repository root', () => {
        expect(folderPathOf('uuid/Work/Plans')).toBe('Work/Plans')
    })
})

describe('reidentify folders', () => {
    const folders = [
        { id: 'uuid', parentId: null },
        { id: 'uuid/Work', parentId: 'uuid' },
        { id: 'uuid/Work/Plans', parentId: 'uuid/Work' },
        { id: 'uuid/Workshop', parentId: 'uuid' }
    ]

    test('moves the folder and its descendants under the new id', () => {
        const result = reidentifyFolders(folders, 'uuid/Work', 'uuid/Jobs')

        expect(result.map(({ id, parentId }) => [id, parentId])).toEqual([
            ['uuid', null],
            ['uuid/Jobs', 'uuid'],
            ['uuid/Jobs/Plans', 'uuid/Jobs'],
            ['uuid/Workshop', 'uuid']
        ])
    })
})

describe('normalize folder ids', () => {
    test('derives subfolder ids from the repository root and the aliases', () => {
        const folders = [
            { id: 'uuid', alias: 'Vault', parentId: null },
            { id: 'random-1', alias: 'Work', parentId: 'uuid' },
            { id: 'random-2', alias: 'Plans', parentId: 'random-1' }
        ]

        expect(normalizeFolderIds(folders).map(({ id, parentId }) => [id, parentId])).toEqual([
            ['uuid', null],
            ['uuid/Work', 'uuid'],
            ['uuid/Work/Plans', 'uuid/Work']
        ])
    })

    test('keeps the same list when the ids are already derived', () => {
        const folders = [
            { id: 'uuid', alias: 'Vault', parentId: null },
            { id: 'uuid/Work', alias: 'Work', parentId: 'uuid' }
        ]

        expect(normalizeFolderIds(folders)).toBe(folders)
    })
})
