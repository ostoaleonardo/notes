import { hasVanishedPaths } from '../folder-paths'

describe('folder paths between two loads', () => {
    test('need a new note list when a folder was renamed or removed', () => {
        expect(hasVanishedPaths(['', 'trips'], ['', 'travel'])).toBe(true)
    })

    test('keep the note list when folders were only added', () => {
        expect(hasVanishedPaths([''], ['', 'trips'])).toBe(false)
    })
})
