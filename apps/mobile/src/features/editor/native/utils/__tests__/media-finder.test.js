import { createMediaFinder } from '../media-finder'

const listing = {
    paths: new Map([
        ['a.png', 'root'],
        ['trips/a.png', 'trips'],
        ['trips/img/b.png', 'nested'],
        ['work/a.png', 'work']
    ]),
    media: new Map([
        ['a.png', 'any a'],
        ['b.png', 'any b']
    ])
}

const find = createMediaFinder(listing, 'trips/Note.md')

describe('media names written with another case', () => {
    const files = {
        paths: new Map([['Folder/Here.png', 'file:///here']]),
        media: new Map([['Here.png', 'file:///here']])
    }

    test.each(['here.png', 'HERE.PNG', 'folder/here.png'])('finds %s', (reference) => {
        expect(createMediaFinder(files)(reference)).toBe('file:///here')
    })
})

describe('media reference of a note', () => {
    test('prefers the file next to the note', () => {
        expect(find('a.png')).toBe('trips')
        expect(find('img/b.png')).toBe('nested')
    })

    test('follows the parent folder and the repository root', () => {
        expect(find('../work/a.png')).toBe('work')
        expect(find('/a.png')).toBe('root')
        expect(createMediaFinder(listing, 'Note.md')('a.png')).toBe('root')
        expect(find('work/a.png')).toBe('work')
    })

    test('finds a partial path and a bare name anywhere', () => {
        expect(createMediaFinder(listing, 'Note.md')('img/b.png')).toBe('nested')
        expect(createMediaFinder(listing, 'Note.md')('b.png')).toBe('any b')
    })

    test('gives nothing for a path that does not exist', () => {
        expect(find('other/a.png')).toBeUndefined()
    })
})
