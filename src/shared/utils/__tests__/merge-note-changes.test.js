import { mergeNoteChanges } from '../merge-note-changes'

const base = {
    note: 'first line\nsecond line\nthird line',
    tags: ['a'],
    properties: { x: 1 },
    rawFrontmatter: null,
    invalidFrontmatter: null
}

describe('merge note changes', () => {
    test('returns the merged note in the shape the editor uses', () => {
        const mine = { ...base, note: 'first line edited\nsecond line\nthird line', tags: ['a', 'b'] }
        const theirs = { ...base, note: 'first line\nsecond line\nthird line edited', properties: { x: 2 } }

        const { merged, lostExternalText } = mergeNoteChanges({ base, mine, theirs })

        expect(merged).toEqual({
            note: 'first line edited\nsecond line\nthird line edited',
            tags: ['a', 'b'],
            properties: { x: 2 },
            rawFrontmatter: null,
            invalidFrontmatter: null
        })
        expect(lostExternalText).toBe(false)
    })

    test('flags the loss when the same line was rewritten on both sides', () => {
        const mine = { ...base, note: 'first line\nsecond mine\nthird line' }
        const theirs = { ...base, note: 'first line\nsecond theirs\nthird line' }

        const { merged, lostExternalText } = mergeNoteChanges({ base, mine, theirs })

        expect(merged.note).toBe(mine.note)
        expect(lostExternalText).toBe(true)
    })

    test('fills missing fields with empty values', () => {
        const { merged } = mergeNoteChanges({ base: {}, mine: {}, theirs: {} })

        expect(merged).toEqual({
            note: '',
            tags: [],
            properties: {},
            rawFrontmatter: null,
            invalidFrontmatter: null
        })
    })
})
