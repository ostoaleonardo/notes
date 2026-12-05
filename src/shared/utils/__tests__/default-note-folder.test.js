import { defaultNoteFolderSettings, resolveDefaultNoteFolder } from '../default-note-folder'

const ACTIVE = { id: 'root' }
const TREE = [{ id: 'root' }, { id: 'root/Work' }, { id: 'root/Work/Deep' }]

const resolveWith = (settings) => resolveDefaultNoteFolder({
    settings,
    activeFolder: ACTIVE,
    tree: TREE
})

describe('resolve default note folder', () => {
    test('uses the folder at the configured path', () => {
        expect(resolveWith({ newFileLocation: 'folder', newFileFolderPath: 'Work/Deep' }))
            .toBe('root/Work/Deep')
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
    test('points at the path of the chosen folder', () => {
        expect(defaultNoteFolderSettings('root/Work', 'root')).toEqual({
            newFileLocation: 'folder',
            newFileFolderPath: 'Work'
        })
    })

    test('resets to the root when the root is chosen', () => {
        const reset = { newFileLocation: 'root', newFileFolderPath: '' }

        expect(defaultNoteFolderSettings('', 'root')).toEqual(reset)
        expect(defaultNoteFolderSettings('root', 'root')).toEqual(reset)
    })
})
