import { parseReadMarkdown, renderReadHtml } from '../../shared/markdown-dom-render-html'
import { createReadCache, resolveReadContext } from '../read-resolution'
import { readBlocks } from '../virtual-read/footnotes'
import { createWindowRenderer } from '../virtual-read/window-renderer'

const FENCE = /^\s{0,3}(```|~~~)/
const DEFINITION = /^\[(\^?)[^\]]+\]:/
const MATH_FENCE = '$$'
const INDENTED = /^(\s|$)/

const FOOTNOTE_REFERENCE = /\[\^([^\]\s]+)\]/g

const numberFootnotes = (text, blocks) => {
    const defined = new Set([...text.matchAll(/^ {0,3}\[\^([^\]\s]+)\]:/gm)].map((match) => match[1]))
    const footnotes = []
    const ids = new Map()

    blocks.forEach((block) => {
        block.footnotes = []
        const body = text.slice(block.start, block.end).replace(/^ {0,3}\[\^[^\]\s]+\]:/gm, '')

        for (const match of body.matchAll(FOOTNOTE_REFERENCE)) {
            const label = match[1]

            if (!defined.has(label)) continue

            if (!ids.has(label)) {
                ids.set(label, footnotes.length)
                footnotes.push({ label, references: 0, firstBlock: blocks.indexOf(block) })
            }

            const id = ids.get(label)
            let used = block.footnotes.find((entry) => entry.index === id)

            if (!used) {
                used = { index: id, before: footnotes[id].references }
                block.footnotes.push(used)
            }

            footnotes[id].references += 1
        }
    })

    return footnotes
}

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

    const footnotes = numberFootnotes(text, blocks)

    return { blocks, definitions, footnotes, footnoteCount: footnotes.length }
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

const openSource = ({ blocks, definitions, footnotes }, text) => {
    const hoisted = definitions.map(({ start, end }) => text.slice(start, end).trimEnd())
    const references = footnotes
        .flatMap(({ label, references: count }) => Array(count).fill(`[^${label}]`))
        .join(' ')

    return {
        read: async (position) => {
            const block = blocks[position]
            const body = block ? text.slice(block.start, block.end).trimEnd() : references
            const seed = (block?.footnotes ?? []).map(({ index, before }) => ({
                label: footnotes[index].label,
                id: index,
                before
            }))

            return { text: [body, ...hoisted].join('\n\n'), footnotes: seed }
        }
    }
}

const renderWindows = async (text) => {
    const index = scan(text)
    const renderer = createWindowRenderer({ source: openSource(index, text), services })
    const html = []

    for (const [position, block] of readBlocks(index).entries()) {
        html.push(await renderer.render({ ...block, position }))
    }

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

const FOOTNOTES = {
    'two footnotes in order': 'first claim[^a]\n\nfiller\n\nsecond claim[^b]\n\n[^a]: note a\n\n[^b]: note b\n',
    'footnotes referenced out of definition order': 'x[^b]\n\nfiller\n\ny[^a]\n\n[^a]: note a\n\n[^b]: note b\n',
    'a footnote referenced from several blocks': 'x[^a]\n\nmiddle\n\ny[^a] and z[^b]\n\nlast[^a]\n\n[^a]: note a\n\n[^b]: note b\n',
    'a footnote used twice in one block': 'x[^a] and again[^a]\n\nother\n\n[^a]: note a\n',
    'a footnote with formatted text and a link': 'x[^a]\n\nfiller\n\n[^a]: **bold** and [[Alpha]]\n',
    'a footnote defined before its reference': '[^a]: note a\n\nfiller\n\nlater[^a]\n',
    'case sensitive labels': 'x[^A] y[^a]\n\nfiller\n\n[^a]: lower\n\n[^A]: upper\n',
    'an unreferenced definition': 'plain\n\nfiller\n\n[^a]: note a\n'
}

describe('windowed footnote rendering matches rendering the whole note', () => {
    test.each(Object.entries(FOOTNOTES))('%s', async (_, text) => {
        await expectEquivalent(text)
    })
})

describe('footnotes in windowed read rendering', () => {
    const text = FOOTNOTES['two footnotes in order']

    test('numbers the second footnote two even though it sits in a later window', async () => {
        const html = await renderWindows(text)

        expect(html).toContain('href="#fn2"')
        expect(html).toContain('<li id="fn2" class="footnote-item">')
    })

    test('renders a single footnote section at the end of the note', async () => {
        const html = await renderWindows(text)

        expect(html.match(/class="footnotes"/g)).toHaveLength(1)
        expect(html.lastIndexOf('class="footnotes"')).toBeGreaterThan(html.indexOf('second claim'))
    })

    test('links the second reference of a footnote with a sub index', async () => {
        const html = await renderWindows(FOOTNOTES['a footnote used twice in one block'])

        expect(html).toContain('id="fnref1:1"')
    })
})
