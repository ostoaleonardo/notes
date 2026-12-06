import { renderHook } from '@testing-library/react-native'
import { Directory, File } from 'expo-file-system'

import { useFileStorage } from '../use-file-storage'

jest.mock('expo-file-system', () => {
    const registry = new Map()

    const removeFromParents = (uri) => {
        for (const entry of registry.values()) {
            if (entry.children) entry.children = entry.children.filter((child) => child.uri !== uri)
        }
    }

    class MockFile {
        constructor(uri) {
            this.uri = uri
            this.name = uri.split('/').pop()
        }

        async text() {
            return registry.get(this.uri)?.content ?? ''
        }

        async bytes() {
            return new Uint8Array()
        }

        write(content) {
            registry.set(this.uri, { ...registry.get(this.uri), content })
        }

        open() {
            const uri = this.uri
            return {
                writeBytesSync: (bytes) => {
                    const entry = registry.get(uri)
                    registry.set(uri, { ...entry, content: new TextDecoder().decode(bytes) })
                },
                close: () => { }
            }
        }

        get exists() {
            return registry.has(this.uri)
        }

        create() {
            registry.set(this.uri, { content: '' })
            new MockDirectory(this.uri.slice(0, this.uri.lastIndexOf('/')))._addChild(this)
        }

        delete() {
            registry.delete(this.uri)
            removeFromParents(this.uri)
        }
    }

    class MockDirectory {
        constructor(uri) {
            this.uri = uri
            this.name = uri.split('/').pop()
        }

        get exists() {
            return registry.has(this.uri)
        }

        list() {
            return registry.get(this.uri)?.children ?? []
        }

        createFile(name, type) {
            const uri = `${this.uri}/${name}`
            registry.set(uri, { content: '', type })
            const file = new MockFile(uri)
            this._addChild(file)
            return file
        }

        createDirectory(name) {
            const uri = `${this.uri}/${name}`
            registry.set(uri, { children: [] })
            const directory = new MockDirectory(uri)
            this._addChild(directory)
            return directory
        }

        create() {
            registry.set(this.uri, { children: [] })
            new MockDirectory(this.uri.slice(0, this.uri.lastIndexOf('/')))._addChild(this)
        }

        delete() {
            registry.delete(this.uri)
            removeFromParents(this.uri)
        }

        _addChild(entry) {
            const self = registry.get(this.uri) || { children: [] }
            self.children = [...(self.children || []), entry]
            registry.set(this.uri, self)
        }
    }

    return {
        File: MockFile,
        Directory: MockDirectory,
        FileMode: { Truncate: 'truncate' },
        __registry: registry
    }
})

const registry = require('expo-file-system').__registry

const seedDirectory = (uri, children) => registry.set(uri, { children })
const setFileContent = (uri, content) => registry.set(uri, { ...registry.get(uri), content })

const renderFileStorageHook = () => renderHook(() => useFileStorage())

beforeEach(() => {
    registry.clear()
})

describe('list markdown files', () => {
    test('keeps only .md files and excludes json files', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [
            new File('content://repo/note.md'),
            new File('content://repo/NOTE-UPPER.MD'),
            new File('content://repo/data.json'),
            new File('content://repo/image.png'),
            new Directory('content://repo/templates')
        ])

        const files = await result.current.scanMarkdownFiles('content://repo')

        expect(files.map((f) => f.name)).toEqual(['note.md', 'NOTE-UPPER.MD'])
    })
})

describe('list subdirectories', () => {
    test('excludes dotfolders and reserved folder names', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [
            new Directory('content://repo/subfolder'),
            new Directory('content://repo/.hidden'),
            new Directory('content://repo/templates'),
            new Directory('content://repo/images'),
            new File('content://repo/note.md')
        ])

        const directories = await result.current.scanSubdirectories('content://repo')

        expect(directories.map((d) => d.name)).toEqual(['subfolder'])
    })
})

describe('write note file', () => {
    test('replaces an existing file with the same name', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [new File('content://repo/note.md')])
        setFileContent('content://repo/note.md', 'old content')

        result.current.writeNoteFile('content://repo', '', 'note.md', 'new content')

        const children = registry.get('content://repo').children
        expect(children).toHaveLength(1)
        expect(registry.get('content://repo/note.md').content).toBe('new content')
    })

    test('creates the file when it does not exist yet', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [])

        result.current.writeNoteFile('content://repo', '', 'note.md', 'fresh')

        expect(
            registry.get('content://repo').children.map((entry) => entry.name)
        ).toEqual(['note.md'])
        expect(registry.get('content://repo/note.md').content).toBe('fresh')
    })
})

describe('rename note file', () => {
    test('moves the content under the new filename and deletes the old file', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [new File('content://repo/old.md')])
        setFileContent('content://repo/old.md', 'hello world')

        await result.current.renameNoteFile('content://repo', '', 'old.md', 'new.md')

        const children = registry.get('content://repo').children.map((entry) => entry.name)
        expect(children).toEqual(['new.md'])
        expect(await new File('content://repo/new.md').text()).toBe('hello world')
    })

    test('does nothing when the source file does not exist', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [])

        await result.current.renameNoteFile('content://repo', '', 'missing.md', 'new.md')

        expect(registry.get('content://repo').children).toEqual([])
    })
})

describe('native note moves', () => {
    const native = jest.requireMock('repository-engine').default

    test('moves a note through the native repository', async () => {
        const { result } = await renderFileStorageHook()

        native.moveNote.mockResolvedValueOnce({ status: 'moved', uri: 'content://bin/note.md', modified: 3 })

        const moved = await result.current.moveNote({
            rootPath: 'content://root',
            filename: 'note.md',
            from: { folderId: 'repo', path: '' },
            to: { folderId: 'repo/Bin', path: 'Bin' }
        })

        expect(moved).toEqual({ status: 'moved', updatedAt: 3 })
    })

    test('trashes a note through the native repository', async () => {
        const { result } = await renderFileStorageHook()

        native.trashNote.mockResolvedValueOnce('note (2).md')

        const target = await result.current.trashNote({
            repositoryId: 'repo',
            rootPath: 'content://root',
            folderPath: '',
            filename: 'note.md'
        })

        expect(target).toBe('note (2).md')
        expect(native.trashNote).toHaveBeenCalledWith('repo', 'content://root', '', 'note.md', '.trash')
    })
})

describe('notes folder', () => {
    test('does not list the notes folder as a subdirectory', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://root', [])
        result.current.createFolder('content://root', '.notes')

        expect(registry.has('content://root/.notes')).toBe(true)
        expect(await result.current.scanSubdirectories('content://root', '')).toEqual([])
    })
})

describe('versions', () => {
    const native = jest.requireMock('repository-engine').default

    test('writes and reads the versions of a note through the native repository', async () => {
        const { result } = await renderFileStorageHook()

        await result.current.writeVersions('content://root', 'Work/note.md', [{ id: 'v1' }])
        native.versionsRead.mockResolvedValueOnce('[{"id":"v1"}]')

        expect(native.versionsWrite).toHaveBeenCalledWith(
            'content://root',
            'Work/note.md',
            '[{"id":"v1"}]'
        )
        expect(
            await result.current.readVersions('content://root', 'Work/note.md')
        ).toEqual([{ id: 'v1' }])
    })
})

describe('clear repository', () => {
    test('deletes every note and its versions', async () => {
        const native = jest.requireMock('repository-engine').default
        const { result } = await renderFileStorageHook()

        seedDirectory('content://root', [])
        seedDirectory('content://root/Work', [new File('content://root/Work/a.md')])
        setFileContent('content://root/Work/a.md', 'body')

        await result.current.clearRepository({ rootPath: 'content://root', folderPath: 'Work' })

        expect(result.current.fileExists('content://root', 'Work', 'a.md')).toBe(false)
        expect(native.versionsDelete).toHaveBeenCalledWith('content://root', 'Work/a.md')
    })
})

describe('special folders', () => {
    test('creates a folder once and reuses it afterwards', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [])

        const first = result.current.ensureFolder('content://repo', 'images')
        const second = result.current.ensureFolder('content://repo', 'images')

        expect(first.uri).toBe('content://repo/images')
        expect(second.uri).toBe(first.uri)
        expect(registry.get('content://repo').children).toHaveLength(1)
    })
})

describe('delete folder', () => {
    test('removes the folder and reports it as missing', async () => {
        const { result } = await renderFileStorageHook()

        seedDirectory('content://repo', [new Directory('content://repo/Work')])
        seedDirectory('content://repo/Work', [])

        expect(result.current.folderExists('content://repo', 'Work')).toBe(true)

        result.current.deleteFolder('content://repo', 'Work')

        expect(result.current.folderExists('content://repo', 'Work')).toBe(false)
    })
})

describe('rename folder', () => {
    const native = jest.requireMock('repository-engine').default
    const request = {
        repositoryId: 'repo',
        rootPath: 'content://root',
        folderPath: 'Old',
        newName: 'New'
    }

    test('renames through the native repository and returns the new uri', async () => {
        const { result } = await renderFileStorageHook()

        native.renameFolder.mockResolvedValueOnce({ path: 'New', uri: 'content://repo/New/' })

        const renamed = await result.current.renameFolder(request)

        expect(renamed).toEqual({ path: 'New', uri: 'content://repo/New/' })
        expect(native.renameFolder).toHaveBeenCalledWith('repo', 'content://root', 'Old', 'New')
    })

    test('propagates a failed rename', async () => {
        const { result } = await renderFileStorageHook()

        native.renameFolder.mockRejectedValueOnce(new Error('cannot rename'))

        await expect(result.current.renameFolder(request)).rejects.toThrow('cannot rename')
    })
})
