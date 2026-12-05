import { pinnedIdsFromItems, pinnedItemsWithIds } from '../pinned-items'

const file = (path, extra = {}) => ({ type: 'file', ctime: 1, path, ...extra })

describe('pinned ids from items', () => {
    test('maps a note in the repository root to its id', () => {
        const ids = pinnedIdsFromItems([file('a.md')])

        expect(ids).toEqual(new Set(['a.md']))
    })

    test('keeps the path of notes in nested folders', () => {
        const ids = pinnedIdsFromItems([file('Work/b.md'), file('Work/Deep/c.md')])

        expect(ids).toEqual(new Set([
            'Work/b.md',
            'Work/Deep/c.md'
        ]))
    })

    test('maps a template to its template id', () => {
        const ids = pinnedIdsFromItems([file('templates/sub/daily.md')])

        expect(ids).toEqual(new Set(['template:sub/daily.md']))
    })


    test('skips items that are not plain notes', () => {
        const ids = pinnedIdsFromItems([
            { type: 'folder', ctime: 1, path: 'Work' },
            file('a.md', { subpath: '#Heading' }),
            { type: 'search', ctime: 1, query: 'tag:#todo' }
        ])

        expect(ids.size).toBe(0)
    })
})

describe('pinned items with ids', () => {
    const change = (items, previous, next) => pinnedItemsWithIds({
        items,
        previousIds: new Set(previous),
        nextIds: new Set(next),
        now: 99
    })

    test('appends an item with the relative path of a newly pinned note', () => {
        const items = change([], [], ['Work/b.md'])

        expect(items).toEqual([file('Work/b.md', { ctime: 99 })])
    })

    test('appends a template item under the templates folder', () => {
        expect(change([], [], ['template:daily.md'])).toEqual([
            file('templates/daily.md', { ctime: 99 })
        ])
    })

    test('removes the item of an unpinned note and keeps the rest', () => {
        const items = [file('a.md'), file('Work/b.md')]

        expect(change(items, ['a.md'], [])).toEqual([file('Work/b.md')])
    })

    test('keeps items it does not understand', () => {
        const folder = { type: 'folder', ctime: 1, path: 'Work' }
        const heading = file('a.md', { subpath: '#Heading' })

        const items = change([folder, heading], [], ['z.md'])

        expect(items).toEqual([folder, heading, file('z.md', { ctime: 99 })])
    })

    test('does not duplicate a note that is already listed', () => {
        const items = [file('a.md')]

        expect(change(items, [], ['a.md'])).toEqual(items)
    })

})
