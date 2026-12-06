import { pinnedPathsFromItems, pinnedItemsFromPaths } from '../pinned-items'

const file = (path, extra = {}) => ({ type: 'file', ctime: 1, path, ...extra })

describe('pinned paths from items', () => {
    test('keeps the path of a note in the repository root', () => {
        const paths = pinnedPathsFromItems([file('a.md')])

        expect(paths).toEqual(new Set(['a.md']))
    })

    test('keeps the path of notes in nested folders', () => {
        const paths = pinnedPathsFromItems([file('Work/b.md'), file('Work/Deep/c.md')])

        expect(paths).toEqual(new Set([
            'Work/b.md',
            'Work/Deep/c.md'
        ]))
    })

    test('keeps the path of a template under the templates folder', () => {
        const paths = pinnedPathsFromItems([file('templates/sub/daily.md')])

        expect(paths).toEqual(new Set(['templates/sub/daily.md']))
    })

    test('skips items that are not plain notes', () => {
        const paths = pinnedPathsFromItems([
            { type: 'folder', ctime: 1, path: 'Work' },
            file('a.md', { subpath: '#Heading' }),
            { type: 'search', ctime: 1, query: 'tag:#todo' }
        ])

        expect(paths.size).toBe(0)
    })
})

describe('pinned items from paths', () => {
    const change = (items, previous, next) => pinnedItemsFromPaths({
        items,
        previousPaths: new Set(previous),
        nextPaths: new Set(next),
        now: 99
    })

    test('appends an item with the relative path of a newly pinned note', () => {
        const items = change([], [], ['Work/b.md'])

        expect(items).toEqual([file('Work/b.md', { ctime: 99 })])
    })

    test('appends a template item under the templates folder', () => {
        expect(change([], [], ['templates/daily.md'])).toEqual([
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
