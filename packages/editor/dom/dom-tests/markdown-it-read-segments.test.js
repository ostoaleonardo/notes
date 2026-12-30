import { parseNoteMarkdown, renderMarkdownHtml, renderReadHtml } from '../../shared/markdown-dom-render-html'
import { groupChunks } from '../read-chunks'
import { SEGMENT_CLASS, SEGMENT_LINES, SEGMENT_MIN_BREAKS } from '../constants/read-chunks'

const lines = (count, line = (i) => `line ${i}`) => (
    Array.from({ length: count }, (_, i) => line(i)).join('\n')
)

const render = (text) => {
    const container = document.createElement('div')
    container.innerHTML = renderReadHtml(parseNoteMarkdown(text))
    return container
}

const segmentsOf = (container) => [...container.querySelectorAll(`.${SEGMENT_CLASS}`)]

describe('long paragraph segments', () => {
    test('leaves a short paragraph as a single block', () => {
        const container = render(lines(SEGMENT_MIN_BREAKS))

        expect(segmentsOf(container)).toHaveLength(0)
        expect(container.querySelectorAll('p')).toHaveLength(1)
    })

    test('splits a long paragraph into blocks of a fixed number of lines', () => {
        const segments = segmentsOf(render(lines(SEGMENT_LINES * 5)))

        expect(segments).toHaveLength(5)
        expect(segments[1].textContent.startsWith(`line ${SEGMENT_LINES}`)).toBe(true)
    })

    test('marks only the first and the last block for outer spacing', () => {
        const segments = segmentsOf(render(lines(SEGMENT_LINES * 3)))

        expect(segments.map((segment) => segment.className)).toEqual([
            'read-segment read-segment-first',
            'read-segment',
            'read-segment read-segment-last'
        ])
    })

    test('keeps every line of the paragraph', () => {
        const text = lines(SEGMENT_LINES * 3 + 7)
        const rendered = segmentsOf(render(text)).map((segment) => segment.innerHTML.replace(/<br>\n?/g, '\n'))

        expect(rendered.join('\n')).toBe(text)
    })

    test('does not cut formatting that spans several lines', () => {
        const text = `${lines(SEGMENT_LINES - 1)}\n**bold\nacross**\n${lines(SEGMENT_MIN_BREAKS)}`
        const container = render(text)

        expect(container.querySelectorAll('strong')).toHaveLength(1)
        expect(container.querySelector('strong').textContent).toContain('across')
    })

    test('lets the chunker insert the paragraph in several chunks', () => {
        const { tokens } = parseNoteMarkdown(lines(SEGMENT_LINES * 20))

        expect(groupChunks(tokens).length).toBeGreaterThan(1)
    })

    test('does not segment html used outside the reading view', () => {
        expect(renderMarkdownHtml(lines(SEGMENT_LINES * 3))).not.toContain(SEGMENT_CLASS)
    })

    test('does not touch paragraphs nested in lists', () => {
        const text = `- ${lines(SEGMENT_MIN_BREAKS + 50)}`

        expect(segmentsOf(render(text))).toHaveLength(0)
    })
})
