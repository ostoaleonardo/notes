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

    const noteFile = (rootUri, ...segments) => {
        const { File } = require('expo-file-system')

        return new File([rootUri, ...segments.filter(Boolean)].join('/'))
    }

    const joinSegments = (rootUri, path) => [rootUri, path].filter(Boolean).join('/')

    return {
        __esModule: true,
        default: {
            entryInfo: (rootUri, path) => {
                if (!path) return { uri: rootUri, isDirectory: true, lastModified: null, size: null }

                const cut = path.lastIndexOf('/')
                const parent = joinSegments(rootUri, path.slice(0, Math.max(cut, 0)))
                const entry = listEntries(parent).find((item) => item.name === path.slice(cut + 1))

                return entry ? { ...entry, size: entry.size ?? null } : null
            },
            writeNoteFile: (rootUri, folderPath, filename, text) => {
                const file = noteFile(rootUri, folderPath, filename)

                if (!file.exists) file.create()
                file.write(text)

                return file.lastModified
            },
            deleteNoteFile: (rootUri, folderPath, filename) => {
                const file = noteFile(rootUri, folderPath, filename)

                if (file.exists) file.delete()
            },
            createFolder: (rootUri, path) => {
                const { Directory } = require('expo-file-system')
                const directory = new Directory(joinSegments(rootUri, path))

                if (!directory.exists) directory.create({ intermediates: true })
            },
            copyFileIntoFolder: async (sourceUri, rootUri, folderPath, filename) => {
                const { Directory, File } = require('expo-file-system')
                const source = new File(sourceUri)
                const bytes = await source.bytes()
                const file = new Directory(joinSegments(rootUri, folderPath))
                    .createFile(filename, source.type || 'image/jpeg')

                file.write(bytes)

                return { uri: file.uri, name: file.name }
            },
            deleteFolder: (rootUri, path) => {
                const { Directory } = require('expo-file-system')
                const directory = new Directory(joinSegments(rootUri, path))

                if (directory.exists) directory.delete()
            },
            readNotes: async (rootUri, paths) => Promise.all(paths.map((path) => {
                const file = noteFile(rootUri, path)

                return file.exists ? file.text() : null
            })),
            noteModified: async (rootUri, folderPath, filename) => {
                const file = noteFile(rootUri, folderPath, filename)

                return file.exists ? file.lastModified : null
            },
            listFolder: async (rootUri, folderPath) => {
                const entries = listEntries([rootUri, folderPath].filter(Boolean).join('/'))

                return {
                    uris: entries.map((entry) => entry.uri),
                    names: entries.map((entry) => entry.name),
                    directories: entries.map((entry) => entry.isDirectory),
                    lastModified: entries.map((entry) => entry.lastModified),
                    sizes: entries.map((entry) => entry.size ?? null)
                }
            },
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
            hasLinkBreakingChars: (title) => /[#^[\]]/.test(title),
            titleTaken: (existing, title, current) => {
                const { sanitizeFilename, uniqueFilename } = require('../jest/core-names')
                const stem = sanitizeFilename(title, '.md')

                return uniqueFilename(existing, stem, '.md', current) !== `${stem}.md`
            },
            mergeNote: (base, mine, theirs) => {
                const { mergeNote } = require('../jest/core-merge')

                return mergeNote(base, mine, theirs)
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
            addListener: jest.fn(() => ({ remove: jest.fn() })),
            deleteFolderIndex: jest.fn(async () => {}),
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
            hasDirectAccess: () => false,
            requestDirectAccess: () => {},
            revokePermissions: () => {}
        }
    }
})
