import { pinnedPathsFromItems } from '../pinned-items'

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
