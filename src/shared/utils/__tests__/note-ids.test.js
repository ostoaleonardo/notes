import { noteIdToPath, notePathToId } from '../note-ids'

describe('note id to path', () => {
    test('keeps a note id, which already is its path', () => {
        expect(noteIdToPath('Work/a.md')).toBe('Work/a.md')
    })

    test('maps a template id to the templates folder', () => {
        expect(noteIdToPath('template:t.md')).toBe('templates/t.md')
    })
})

describe('note path to id', () => {
    test('keeps a note path, which already is its id', () => {
        expect(notePathToId('Work/a.md')).toBe('Work/a.md')
    })

    test('maps a templates path to a template id', () => {
        expect(notePathToId('templates/t.md')).toBe('template:t.md')
    })
})
