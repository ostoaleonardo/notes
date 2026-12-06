export const repository = {
    id: 'root',
    uri: 'file:///root',
    name: 'root',
    createdAt: 1
}

const otherRepository = {
    id: 'other',
    uri: 'file:///other',
    name: 'other',
    createdAt: 2
}

export const makeProps = (overrides = {}) => {
    const repositories = overrides.repositories ?? [repository, otherRepository]

    return {
        repositories,
        folders: [
            { repositoryId: 'root', path: '', name: 'root', uri: 'file:///root', parentPath: null },
            { repositoryId: 'root', path: 'child', name: 'child', uri: 'file:///root/child', parentPath: '' },
            { repositoryId: 'root', path: 'child/grand', name: 'grand', uri: 'file:///root/child/grand', parentPath: 'child' }
        ],
        activeRepository: repository,
        activeRepositoryId: 'root',
        folderEntries: {
            root: [
                { path: 'child', uri: 'file:///root/child' },
                { path: 'child/grand', uri: 'file:///root/child/grand' }
            ],
            other: []
        },
        pro: false,
        busyRef: { current: false },
        fileStorage: {
            createSubdirectory: jest.fn((uri, name) => ({ uri: `${uri}/${name}`, name })),
            deleteDirectory: jest.fn(),
            renameFolder: jest.fn(async ({ rootUri, newName }) => ({
                path: newName,
                uri: `${rootUri}/${newName}`
            })),
            removeFolder: jest.fn(async () => {}),
            findDirectory: jest.fn(() => null),
            getOrCreateTemplatesFolder: jest.fn((uri) => ({ uri: `${uri}/templates` })),
            getOrCreateImagesFolder: jest.fn((uri) => ({ uri: `${uri}/images` })),
            deleteFolderIndex: jest.fn()
        },
        seedWelcomeNote: jest.fn(async () => null),
        setPendingWelcomeNoteId: jest.fn(),
        persistRepositories: jest.fn(async () => {}),
        persistFolderEntries: jest.fn(async () => {}),
        persistActiveRepository: jest.fn(async () => {}),
        seedTemplates: jest.fn(),
        buildRepository: jest.fn((directory) => ({
            id: 'built',
            uri: directory.uri,
            name: directory.name,
            createdAt: 3
        })),
        scanFolderEntries: jest.fn(async () => []),
        ...overrides
    }
}
