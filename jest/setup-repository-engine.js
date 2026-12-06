jest.mock('repository-engine', () => {
    const listEntries = (uri) => {
        const { Directory } = require('expo-file-system')

        return new Directory(uri).list().map((entry) => ({
            uri: entry.uri,
            name: entry.name,
            isDirectory: entry instanceof Directory,
            lastModified: entry.lastModified ?? null
        }))
    }

    const readTextFiles = (uris) => {
        const { File } = require('expo-file-system')
        return Promise.all(uris.map((uri) => new File(uri).text()))
    }

    const noteFile = (rootUri, ...segments) => {
        const { File } = require('expo-file-system')

        return new File([rootUri, ...segments.filter(Boolean)].join('/'))
    }

    return {
        __esModule: true,
        default: {
            readNotes: async (rootUri, paths) => Promise.all(paths.map((path) => {
                const file = noteFile(rootUri, path)

                return file.exists ? file.text() : null
            })),
            noteModified: async (rootUri, folderPath, filename) => {
                const file = noteFile(rootUri, folderPath, filename)

                return file.exists ? file.lastModified : null
            },
            listDirectory: async (uri) => {
                const entries = listEntries(uri)

                return {
                    uris: entries.map((entry) => entry.uri),
                    names: entries.map((entry) => entry.name),
                    directories: entries.map((entry) => entry.isDirectory),
                    lastModified: entries.map((entry) => entry.lastModified),
                    sizes: entries.map((entry) => entry.size ?? null)
                }
            },
            readTextFiles,
            renameFolder: jest.fn(async (repositoryId, rootUri, path, newName) => ({
                path: newName,
                uri: `${rootUri}/${newName}/`
            })),
            removeFolder: jest.fn(async () => {}),
            trashNote: jest.fn(async (repositoryId, rootUri, folderPath, filename) => filename),
            moveNote: jest.fn(async () => ({ status: 'moved', uri: null, modified: 0 })),
            stateRead: jest.fn(async () => null),
            stateWrite: jest.fn(async () => {}),
            stateDelete: jest.fn(async () => {}),
            versionsRead: jest.fn(async () => null),
            versionsWrite: jest.fn(async () => {}),
            versionsDelete: jest.fn(async () => {}),
            versionsCommit: jest.fn(async () => true),
            versionsRename: jest.fn(async () => {}),
            versionsMigrateLegacy: jest.fn(async () => {}),
            sanitizeFilename: (title, extension) => {
                const { sanitizeFilename } = require('../jest/core-names')

                return sanitizeFilename(title, extension)
            },
            uniqueFilename: (existing, stem, extension, current) => {
                const { uniqueFilename } = require('../jest/core-names')

                return uniqueFilename(existing, stem, extension, current)
            },
            findBacklinkPaths: async (...args) => {
                const { findBacklinkPaths } = require('../jest/core-links')

                return findBacklinkPaths(...args)
            },
            renameLinksInBodies: async (...args) => {
                const { renameLinksInBodies } = require('../jest/core-links')

                return renameLinksInBodies(...args)
            },
            composeNote: (tags, propertiesJson, invalidFrontmatter, rawFrontmatter, body) => {
                const { buildNoteFileContent } = require('@/shared/utils/frontmatter')

                return buildNoteFileContent({
                    tags,
                    properties: JSON.parse(propertiesJson),
                    invalidFrontmatter,
                    rawFrontmatter
                }, body)
            },
            decomposeNote: (content) => {
                const { decomposeNoteFileContent } = require('@/shared/utils/frontmatter')
                const parts = decomposeNoteFileContent(content)

                return {
                    ...parts,
                    propertiesJson: parts.properties == null ? null : JSON.stringify(parts.properties)
                }
            },
            indexRepository: async () => ({}),
            removeRepositoryIndex: jest.fn(async () => {}),
            deleteFolderIndex: jest.fn(async () => {}),
            noteUris: async (rootUri, paths) => paths.map((path) => `${rootUri}/${path}`),
            listAttachments: async (uri) => {
                const { Directory, File } = require('expo-file-system')
                const found = []

                const walk = (directoryUri, folder) => {
                    new Directory(directoryUri).list().forEach((entry) => {
                        if (entry.name.startsWith('.')) return
                        if (entry instanceof Directory) {
                            walk(entry.uri, folder ? `${folder}/${entry.name}` : entry.name)
                        } else if (entry instanceof File && !entry.name.toLowerCase().endsWith('.md')) {
                            found.push({ uri: entry.uri, name: entry.name, folder })
                        }
                    })
                }

                walk(uri, '')

                return {
                    uris: found.map((file) => file.uri),
                    names: found.map((file) => file.name),
                    folders: found.map((file) => file.folder)
                }
            },
            findChild: (uri, name) => (
                listEntries(uri).find((entry) => entry.name === name) ?? null
            ),
            hasDirectAccess: () => false,
            requestDirectAccess: () => {},
            revokePermissions: () => {}
        }
    }
})
