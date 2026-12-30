import { defaultNoteFolderSettings, resolveDefaultNoteFolder } from '../default-note-folder'

const FOLDERS = [
    { path: '', name: 'repo' },
    { path: 'Work', name: 'Work' },
    { path: 'Work/Deep', name: 'Deep' }
]

const resolveWith = (settings) => resolveDefaultNoteFolder({ settings, folders: FOLDERS })

describe('resolve default note folder', () => {
    test('uses the folder at the configured path', () => {
        expect(resolveWith({ newFileLocation: 'folder', newFileFolderPath: 'Work/Deep' }))
            .toBe('Work/Deep')
    })

    test('falls back to the repository root for the root location', () => {
        expect(resolveWith({ newFileLocation: 'root', newFileFolderPath: 'Work' })).toBe('')
    })

    test('falls back to the repository root for unsupported locations', () => {
        expect(resolveWith({ newFileLocation: 'current', newFileFolderPath: 'Work' })).toBe('')
    })

    test('falls back to the repository root when the folder no longer exists', () => {
        expect(resolveWith({ newFileLocation: 'folder', newFileFolderPath: 'Gone' })).toBe('')
    })
})

describe('default note folder settings', () => {
    test('points at the path of the chosen folder', () => {
        expect(defaultNoteFolderSettings('Work')).toEqual({
            newFileLocation: 'folder',
            newFileFolderPath: 'Work'
        })
    })

    test('resets to the root when the root is chosen', () => {
        expect(defaultNoteFolderSettings('')).toEqual({
            newFileLocation: 'root',
            newFileFolderPath: ''
        })
    })
})
