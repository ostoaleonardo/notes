import { buildNotePath, getFolderPathByNote, joinPath, splitPath } from '../note-path'

describe('build note path', () => {
    test('is the bare filename for a note in the repository root', () => {
        expect(buildNotePath('repo', 'Note.md')).toBe('Note.md')
    })

    test('prefixes the folder path for a note in a subfolder', () => {
        expect(buildNotePath('repo/Work/Q1', 'Note.md')).toBe('Work/Q1/Note.md')
    })
})

describe('join and split path', () => {
    test('joins a folder path and a filename', () => {
        expect(joinPath('Work', 'a.md')).toBe('Work/a.md')
        expect(joinPath('', 'a.md')).toBe('a.md')
    })

    test('splits a path into its folder path and filename', () => {
        expect(splitPath('Work/Q1/a.md')).toEqual({ folderPath: 'Work/Q1', filename: 'a.md' })
        expect(splitPath('a.md')).toEqual({ folderPath: '', filename: 'a.md' })
    })
})

describe('get note paths', () => {
    test('maps each note path to its folder path', () => {
        const notes = [{ path: 'a.md' }, { path: 'one/b.md' }]

        const paths = getFolderPathByNote(notes)

        expect(paths.get('a.md')).toBe('')
        expect(paths.get('one/b.md')).toBe('one')
    })
})
