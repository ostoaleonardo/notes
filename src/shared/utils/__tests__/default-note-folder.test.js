import { defaultNoteFolderSettings, resolveDefaultNoteFolder } from '../default-note-folder'

const ACTIVE = { id: 'root' }
const FOLDER_ID_BY_PATH = new Map([
    ['', 'root'],
    ['Work', 'work'],
    ['Work/Deep', 'deep']
])

const resolveWith = (settings) => resolveDefaultNoteFolder({
    settings,
    activeFolder: ACTIVE,
    folderIdByPath: FOLDER_ID_BY_PATH
})

describe('resolve default note folder', () => {
    test('uses the folder at the configured path', () => {
        expect(resolveWith({ newFileLocation: 'folder', newFileFolderPath: 'Work/Deep' }))
            .toBe('deep')
    })

    test('falls back to the repository root for the root location', () => {
        expect(resolveWith({ newFileLocation: 'root', newFileFolderPath: 'Work' })).toBe('root')
    })

    test('falls back to the repository root for unsupported locations', () => {
        expect(resolveWith({ newFileLocation: 'current', newFileFolderPath: 'Work' }))
            .toBe('root')
    })

    test('falls back to the repository root when the folder no longer exists', () => {
        expect(resolveWith({ newFileLocation: 'folder', newFileFolderPath: 'Gone' })).toBe('root')
    })
})

describe('default note folder settings', () => {
    const pathById = new Map([['root', ''], ['work', 'Work']])

    test('points at the path of the chosen folder', () => {
        expect(defaultNoteFolderSettings('work', 'root', pathById)).toEqual({
            newFileLocation: 'folder',
            newFileFolderPath: 'Work'
        })
    })

    test('resets to the root when the root or an unknown folder is chosen', () => {
        const reset = { newFileLocation: 'root', newFileFolderPath: '' }

        expect(defaultNoteFolderSettings('', 'root', pathById)).toEqual(reset)
        expect(defaultNoteFolderSettings('root', 'root', pathById)).toEqual(reset)
        expect(defaultNoteFolderSettings('gone', 'root', pathById)).toEqual(reset)
    })
})
