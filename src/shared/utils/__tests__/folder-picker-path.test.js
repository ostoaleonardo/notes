import { childPath, parentPath, pathName } from '../folder-picker-path'

const ROOTS = ['/storage/emulated/0', '/storage/1234-ABCD']

describe('folder picker path', () => {
    test('joins a child folder under its parent', () => {
        expect(childPath('/storage/emulated/0', 'Notes')).toBe('/storage/emulated/0/Notes')
    })

    test('goes up one folder', () => {
        expect(parentPath('/storage/emulated/0/Notes/Work', ROOTS)).toBe('/storage/emulated/0/Notes')
    })

    test('leaves the volume list when going up from a volume root', () => {
        expect(parentPath('/storage/1234-ABCD', ROOTS)).toBeNull()
    })

    test('names a folder by its last segment', () => {
        expect(pathName('/storage/emulated/0/Notes')).toBe('Notes')
    })
})
