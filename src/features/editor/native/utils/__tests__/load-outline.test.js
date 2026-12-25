import { loadOutline } from '../load-outline'

describe('load outline', () => {
    test('nests the listed headings by level', async () => {
        const listHeadings = jest.fn().mockResolvedValue([
            { level: 1, text: 'Title' },
            { level: 2, text: 'Part' },
            { level: 1, text: 'Next' }
        ])

        const outline = await loadOutline(listHeadings, '# Title')

        expect(outline.map(({ text, depth, hasChildren }) => [text, depth, hasChildren]))
            .toEqual([['Title', 0, true], ['Part', 1, false], ['Next', 0, false]])
    })

    test('asks for an empty text when the note has no content', async () => {
        const listHeadings = jest.fn().mockResolvedValue([])

        await loadOutline(listHeadings, undefined)

        expect(listHeadings).toHaveBeenCalledWith('')
    })

    test('keeps the heading order as the index of each item', async () => {
        const listHeadings = jest.fn().mockResolvedValue([
            { level: 2, text: 'A' },
            { level: 2, text: 'B' }
        ])

        const outline = await loadOutline(listHeadings, 'x')

        expect(outline.map(({ index }) => index)).toEqual([0, 1])
    })
})
