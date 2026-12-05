import { buildFolderIdByPath, noteIdToPath, notePathToId } from '../note-ids'
import { buildFolderPathById, buildNotePath } from '../note-path'

const folders = [
    { id: 'root', parentId: null, alias: 'repo' },
    { id: 'work', parentId: 'root', alias: 'Work' }
]

const pathByFolderId = buildFolderPathById(folders)
const folderIdByPath = buildFolderIdByPath(folders)

describe('note id to path', () => {
    test('maps a note in the root folder', () => {
        expect(noteIdToPath(buildNotePath('root', 'a.md'), pathByFolderId)).toBe('a.md')
    })

    test('maps a note in a subfolder', () => {
        expect(noteIdToPath(buildNotePath('work', 'a.md'), pathByFolderId)).toBe('Work/a.md')
    })

    test('maps a template id to the templates folder', () => {
        expect(noteIdToPath('template:t.md', pathByFolderId)).toBe('templates/t.md')
    })

    test('returns null for an unknown folder', () => {
        expect(noteIdToPath(buildNotePath('gone', 'a.md'), pathByFolderId)).toBeNull()
    })
})

describe('note path to id', () => {
    test('maps a root note and a subfolder note', () => {
        expect(notePathToId('a.md', folderIdByPath)).toBe(buildNotePath('root', 'a.md'))
        expect(notePathToId('Work/a.md', folderIdByPath)).toBe(buildNotePath('work', 'a.md'))
    })

    test('maps a templates path to a template id', () => {
        expect(notePathToId('templates/t.md', folderIdByPath)).toBe('template:t.md')
    })

    test('returns null for an unknown folder', () => {
        expect(notePathToId('Gone/a.md', folderIdByPath)).toBeNull()
    })
})
