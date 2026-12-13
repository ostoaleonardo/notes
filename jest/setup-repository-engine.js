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

    const noteFile = (repositoryId, ...segments) => {
        const { File } = require('expo-file-system')

        return new File([repositoryId, ...segments.filter(Boolean)].join('/'))
    }

    const joinSegments = (repositoryId, path) => [repositoryId, path].filter(Boolean).join('/')

    return {
        __esModule: true,
        default: {
            entryInfo: (repositoryId, path) => {
                if (!path) return { uri: repositoryId, isDirectory: true, lastModified: null, size: null }

                const cut = path.lastIndexOf('/')
                const parent = joinSegments(repositoryId, path.slice(0, Math.max(cut, 0)))
                const entry = listEntries(parent).find((item) => item.name === path.slice(cut + 1))

                return entry ? { ...entry, size: entry.size ?? null } : null
            },
            writeNoteFile: (repositoryId, folderPath, filename, text) => {
                const file = noteFile(repositoryId, folderPath, filename)

                if (!file.exists) file.create()
                file.write(text)

                return file.lastModified
            },
            deleteNoteFile: (repositoryId, folderPath, filename) => {
                const file = noteFile(repositoryId, folderPath, filename)

                if (file.exists) file.delete()
            },
            createFolder: (repositoryId, path) => {
                const { Directory } = require('expo-file-system')
                const directory = new Directory(joinSegments(repositoryId, path))

                if (!directory.exists) directory.create({ intermediates: true })
            },
            copyFileIntoFolder: async (sourceUri, repositoryId, folderPath, filename) => {
                const { Directory, File } = require('expo-file-system')
                const source = new File(sourceUri)
                const bytes = await source.bytes()
                const file = new Directory(joinSegments(repositoryId, folderPath))
                    .createFile(filename, source.type || 'image/jpeg')

                file.write(bytes)

                return { uri: file.uri, name: file.name }
            },
            importAttachment: jest.fn(async (sourceUri, repositoryId, folderPath) => ({
                uri: `${repositoryId}/${folderPath}/imported.jpg`,
                name: 'imported.jpg'
            })),
            deleteFolder: (repositoryId, path) => {
                const { Directory } = require('expo-file-system')
                const directory = new Directory(joinSegments(repositoryId, path))

                if (directory.exists) directory.delete()
            },
            readNotes: async (repositoryId, paths) => Promise.all(paths.map((path) => {
                const file = noteFile(repositoryId, path)

                return file.exists ? file.text() : null
            })),
            noteModified: async (repositoryId, folderPath, filename) => {
                const file = noteFile(repositoryId, folderPath, filename)

                return file.exists ? file.lastModified : null
            },
            listFolder: async (repositoryId, folderPath) => {
                const entries = listEntries([repositoryId, folderPath].filter(Boolean).join('/'))

                return {
                    uris: entries.map((entry) => entry.uri),
                    names: entries.map((entry) => entry.name),
                    directories: entries.map((entry) => entry.isDirectory),
                    lastModified: entries.map((entry) => entry.lastModified),
                    sizes: entries.map((entry) => entry.size ?? null)
                }
            },
            folderTree: async (repositoryId, reserved) => {
                const walk = (folderPath) => listEntries([repositoryId, folderPath].filter(Boolean).join('/'))
                    .filter((entry) => (
                        entry.isDirectory && !entry.name.startsWith('.') && !reserved.includes(entry.name)
                    ))
                    .sort((first, second) => (first.name < second.name ? -1 : 1))
                    .flatMap((entry) => {
                        const path = [folderPath, entry.name].filter(Boolean).join('/')

                        return [path, ...walk(path)]
                    })

                return walk('')
            },
            renameFolder: jest.fn(async (repositoryId, path, newName) => ({
                path: newName,
                uri: `${repositoryId}/${newName}/`
            })),
            removeFolder: jest.fn(async () => { }),
            trashNote: jest.fn(async (repositoryId, folderPath, filename) => filename),
            moveNote: jest.fn(async () => ({ status: 'moved', uri: null, modified: 0 })),
            stateRead: jest.fn(async () => null),
            stateWrite: jest.fn(async () => { }),
            stateUpdate: jest.fn(async (repositoryId, name, action) => {
                const { stateApply, stateNormalize } = require('../jest/core-state')

                return stateApply(name, 'null', action) ?? stateNormalize(name, 'null')
            }),
            stateDelete: jest.fn(async () => { }),
            versionsRead: jest.fn(async () => null),
            versionsWrite: jest.fn(async () => { }),
            versionsDelete: jest.fn(async () => { }),
            versionsCommit: jest.fn(async () => true),
            versionsRename: jest.fn(async () => { }),
            versionsMigrateLegacy: jest.fn(async () => { }),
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
            renameLinksInBodies: async (...args) => {
                const { renameLinksInBodies } = require('../jest/core-links')

                return renameLinksInBodies(...args)
            },
            composeNote: (tags, propertiesJson, invalidFrontmatter, rawFrontmatter, body) => {
                const { buildNoteFileContent } = require('../jest/core-compose')

                return buildNoteFileContent({
                    tags,
                    properties: JSON.parse(propertiesJson),
                    invalidFrontmatter,
                    rawFrontmatter
                }, body)
            },
            decomposeNote: (content) => {
                const { decomposeNoteFileContent } = require('../jest/core-compose')
                const parts = decomposeNoteFileContent(content)

                return {
                    ...parts,
                    propertiesJson: parts.properties == null ? null : JSON.stringify(parts.properties)
                }
            },
            parseSearchQuery: (source) => {
                const { parseSearchQuery } = require('../jest/core-search-parser')

                return JSON.stringify(parseSearchQuery(source))
            },
            searchSnippets: (query, matchCase, content, limit) => {
                const { searchSnippets } = require('../jest/core-search-context')

                return searchSnippets(query, matchCase, content, limit)
            },
            openRepository: jest.fn(),
            addRepository: jest.fn(() => ({ id: 'new-repository', createdAt: 1 })),
            renameRepository: jest.fn(async () => ''),
            storageRoots: jest.fn(() => []),
            indexRepository: async () => ({}),
            removeRepositoryIndex: jest.fn(async () => { }),
            addListener: jest.fn(() => ({ remove: jest.fn() })),
            deleteFolderIndex: jest.fn(async () => { }),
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
                    files: found.map(({ uri: fileUri, name, folder }) => ({
                        uri: fileUri,
                        filename: name,
                        folder
                    })),
                    mediaFilenames: found.map((file) => file.name),
                    mediaUris: found.map((file) => file.uri)
                }
            },
            resolveAttachmentTarget: jest.fn(),
            findAttachmentIndex: jest.fn(),
            formatDate: (moment, language, pattern, fallback) => {
                const [year, month, day] = moment.map(String)

                return (pattern || fallback)
                    .replace('YYYY', year)
                    .replace('MM', month.padStart(2, '0'))
                    .replace('DD', day.padStart(2, '0'))
            },
            adjacentDailyTitle: jest.fn((titles, current, pattern, previous) => {
                const isDaily = (title) => /^\d{4}-\d{2}-\d{2}$/.test(title)
                if (!isDaily(current)) return ''

                const candidates = titles
                    .filter(isDaily)
                    .filter((title) => (previous ? title < current : title > current))
                    .sort()

                return (previous ? candidates.at(-1) : candidates[0]) || ''
            }),
            splitTitlePath: (formatted) => formatted.split('/'),
            stateNormalize: (name, json) => require('../jest/core-state').stateNormalize(name, json),
            stateApply: (name, json, action) => (
                require('../jest/core-state').stateApply(name, json, action)
            ),
            checkTitleFormat: jest.fn(() => ''),
            renderTemplate: (content, title) => content.replace(/\{\{\s*title\s*\}\}/g, title),
            sanitizeAttachmentFolder: jest.fn(),
            decodeAttachmentPath: jest.fn(),
            encodeAttachmentPath: jest.fn(),
            hasDirectAccess: () => false,
            requestDirectAccess: () => { },
            revokePermissions: () => { }
        }
    }
})
