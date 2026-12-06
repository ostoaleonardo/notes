export const repository = {
    id: 'root',
    rootPath: '/root',
    name: 'root',
    createdAt: 1
}

const otherRepository = {
    id: 'other',
    rootPath: '/other',
    name: 'other',
    createdAt: 2
}

export const makeProps = (overrides = {}) => {
    const repositories = overrides.repositories ?? [repository, otherRepository]

    return {
        repositories,
        folders: [
            { repositoryId: 'root', path: '', name: 'root', rootPath: '/root', parentPath: null },
            { repositoryId: 'root', path: 'child', name: 'child', rootPath: '/root', parentPath: '' },
            { repositoryId: 'root', path: 'child/grand', name: 'grand', rootPath: '/root', parentPath: 'child' }
        ],
        activeRepository: repository,
        activeRepositoryId: 'root',
        folderEntries: {
            root: [
                { path: 'child' },
                { path: 'child/grand' }
            ],
            other: []
        },
        pro: false,
        busyRef: { current: false },
        fileStorage: {
            createFolder: jest.fn(),
            ensureFolder: jest.fn(),
            folderExists: jest.fn(() => false),
            deleteFolder: jest.fn(),
            renameFolder: jest.fn(async ({ newName }) => ({ path: newName })),
            removeFolder: jest.fn(async () => {}),
            deleteFolderIndex: jest.fn(),
            renameRepositoryDirectory: jest.fn(async (id, name) => `/parent/${name}`),
            isStorageRoot: jest.fn(() => false)
        },
        seedWelcomeNote: jest.fn(async () => null),
        setPendingWelcomeNoteId: jest.fn(),
        persistRepositories: jest.fn(async () => {}),
        persistFolderEntries: jest.fn(async () => {}),
        persistActiveRepository: jest.fn(async () => {}),
        seedTemplates: jest.fn(),
        buildRepository: jest.fn((directory) => ({
            id: 'built',
            rootPath: directory.rootPath,
            name: directory.name,
            createdAt: 3
        })),
        scanFolderEntries: jest.fn(async () => []),
        ...overrides
    }
}
