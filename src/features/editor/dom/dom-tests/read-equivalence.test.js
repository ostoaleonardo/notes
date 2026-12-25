import { parseReadMarkdown, renderReadHtml } from '../../shared/markdown-dom-render-html'
import { createReadCache, resolveReadContext } from '../read-resolution'
import { createWindowRenderer } from '../virtual-read/window-renderer'

const FENCE = /^\s{0,3}(```|~~~)/
const DEFINITION = /^\[(\^?)[^\]]+\]:/
const MATH_FENCE = '$$'
const INDENTED = /^(\s|$)/

const scan = (text) => {
    const lines = text.split('\n')
    const blocks = []
    const definitions = []
    let offset = 0
    let blockStart = 0
    let fence = null
    let math = false

    lines.forEach((line, index) => {
        const end = offset + line.length + 1
        const marker = FENCE.exec(line)

        if (marker && !fence) fence = marker[1]
        else if (marker && marker[1] === fence) fence = null

        if (!fence && line.trim() === MATH_FENCE) math = !math

        const next = lines[index + 1]
        const isCut = !fence && !math && line.trim() === '' && next !== undefined && !INDENTED.test(next)

        if (!fence && !math && DEFINITION.test(line)) {
            let defEnd = end
            let cursor = index + 1

            while (cursor < lines.length && /^\s+\S/.test(lines[cursor])) {
                defEnd += lines[cursor].length + 1
                cursor += 1
            }

            definitions.push({ start: offset, end: Math.min(defEnd, text.length) })
        }

        if (isCut) {
            blocks.push({ start: blockStart, end: end })
            blockStart = end
        }

        offset = end
    })

    if (blockStart < text.length) blocks.push({ start: blockStart, end: text.length })

    return { blocks, definitions }
}

const services = () => ({
    resolveLinks: async (targets) => Object.fromEntries(targets.map((target) => (
        [target, { path: `${target}.md`, target, anchor: '' }]
    ))),
    resolveMedia: async (names) => Object.fromEntries(names.map((name) => [name, null])),
    loadEmbeds: async (targets) => Object.fromEntries(targets.map((target) => [target, null]))
})

const renderWhole = async (text) => {
    const parsed = parseReadMarkdown(text)
    const context = await resolveReadContext(parsed, services(), createReadCache())

    return renderReadHtml(parsed, context)
}

const renderWindows = async (text) => {
    const { blocks, definitions } = scan(text)
    const source = { definitions, read: async (ranges) => ranges.map(([from, to]) => text.slice(from, to)) }
    const renderer = createWindowRenderer({ source, services })
    const html = []

    for (const block of blocks) html.push(await renderer.render(block))

    return html.join('')
}

const SEGMENT = /\s*class="read-segment[^"]*"/g
const normalize = (html) => html.replace(SEGMENT, '').replace(/>\s+</g, '><').trim()

const expectEquivalent = async (text) => {
    const [whole, windows] = await Promise.all([renderWhole(text), renderWindows(text)])

    expect(normalize(windows)).toBe(normalize(whole))
}

const NOTES = {
    'headings and paragraphs': '# Title\n\nFirst paragraph with **bold** and *italic*.\n\n## Section\n\nSecond paragraph.\n',
    'lists': '- one\n- two\n  - nested\n\n1. first\n2. second\n\n- [ ] task\n- [x] done\n',
    'blockquote': '> quote line\n> another\n\nafter quote\n',
    'fenced code with blank lines': 'before\n\n```js\nconst a = 1\n\nconst b = 2\n```\n\nafter\n',
    'tilde fence': '~~~\nline\n\nline\n~~~\n\ntext\n',
    'table': '| a | b |\n| - | - |\n| 1 | 2 |\n\nafter\n',
    'inline code and html entities': 'use `code` and &amp; entity\n\nnext\n',
    'wiki links': 'see [[Alpha]] and [[Beta|alias]]\n\nthen [[Gamma]]\n',
    'reference links defined later': 'a [site][home] link\n\nmiddle\n\n[Home]: https://example.com\n',
    'reference links defined first': '[Home]: https://example.com\n\nmiddle\n\na [site][home] link\n',
    'math block': 'text\n\n$$\nx^2\n\ny^2\n$$\n\nend\n',
    'callout': '> [!note] Title\n> body\n\nafter\n',
    'horizontal rule': 'one\n\n---\n\ntwo\n',
    'indented code': 'text\n\n    code line\n\n    code line two\n\nafter\n',
    'highlight and tags': '==marked== and #tag text\n\nnext\n',
    'unicode text': 'caf\u00e9 \u{1f600} emoji\n\n\u00f1and\u00fa paragraph\n'
}

describe('windowed read rendering matches rendering the whole note', () => {
    test.each(Object.entries(NOTES))('%s', async (_, text) => {
        await expectEquivalent(text)
    })
})

const FOOTNOTE_NOTE = 'first claim[^a]\n\nfiller\n\nsecond claim[^b]\n\n[^a]: note a\n\n[^b]: note b\n'

describe('footnotes in windowed read rendering', () => {
    test('each footnote reference links to its definition text', async () => {
        const html = await renderWindows(FOOTNOTE_NOTE)

        expect(html).toContain('note a')
        expect(html).toContain('note b')
    })

    test('numbers footnotes from one in every window, unlike the whole note', async () => {
        const [whole, windows] = await Promise.all([renderWhole(FOOTNOTE_NOTE), renderWindows(FOOTNOTE_NOTE)])

        expect(whole).toContain('[2]')
        expect(windows).not.toContain('[2]')
    })
})
