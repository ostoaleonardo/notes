import {
    buildOutline,
    findHeadings,
    getVisibleOutline,
    normalizeHeading
} from '../headings'

const texts = (note) => findHeadings(note).map(({ text }) => text)

describe('find headings', () => {
    test('skips frontmatter, comments, math and fences', () => {
        const note = [
            '---',
            '# yaml',
            '---',
            '# Real',
            '<!--',
            '# commented',
            '-->',
            '$$',
            '# math',
            '$$',
            '```',
            '# code',
            '```',
            '## After'
        ].join('\n')

        expect(texts(note)).toEqual(['Real', 'After'])
    })

    test('reports the offset of each heading in the whole note', () => {
        const note = '---\na: 1\n---\n# One\n\n## Two'

        expect(findHeadings(note).map(({ from }) => from)).toEqual([13, 20])
    })

    test('scans a huge note in linear time', () => {
        const note = Array.from(
            { length: 13000 },
            (_, index) => `## Section ${index}\n\n\`\`\`\ncode\n\`\`\`\n`
        ).join('\n')
        const started = Date.now()

        expect(findHeadings(note)).toHaveLength(13000)
        expect(Date.now() - started).toBeLessThan(2000)
    })

    test('returns level, text and offset of each heading', () => {
        const text = '# Title\n\nbody\n## Second ##\n'

        expect(findHeadings(text)).toEqual([
            { level: 1, text: 'Title', from: 0 },
            { level: 2, text: 'Second', from: 14 }
        ])
    })

    test('skips headings inside code blocks', () => {
        const text = '# Real\n```\n# Fake\n```\n'

        expect(findHeadings(text).map((heading) => heading.text)).toEqual(['Real'])
    })

    test('ignores hashes without a following space', () => {
        expect(findHeadings('#tag\n####### seven')).toEqual([])
    })
})

describe('normalize heading', () => {
    test('ignores case and extra whitespace', () => {
        expect(normalizeHeading('  Mi   Sección ')).toBe(normalizeHeading('mi sección'))
    })
})

describe('build outline', () => {
    const outline = buildOutline(findHeadings('# A\n## B\n### C\n## D\n# E'))

    test('derives depth from nesting', () => {
        expect(outline.map((item) => item.depth)).toEqual([0, 1, 2, 1, 0])
    })

    test('flags headings that contain others', () => {
        expect(outline.map((item) => item.hasChildren)).toEqual([true, true, false, false, false])
    })

    test('does not leave gaps when levels are skipped', () => {
        const skipped = buildOutline(findHeadings('## A\n#### B'))

        expect(skipped.map((item) => item.depth)).toEqual([0, 1])
    })
})

describe('get visible outline', () => {
    const outline = buildOutline(findHeadings('# A\n## B\n### C\n## D\n# E'))

    test('returns everything when nothing is collapsed', () => {
        expect(getVisibleOutline(outline, new Set())).toHaveLength(5)
    })

    test('hides the whole subtree of a collapsed heading', () => {
        const visible = getVisibleOutline(outline, new Set([0]))

        expect(visible.map((item) => item.text)).toEqual(['A', 'E'])
    })

    test('hides only the descendants of a nested collapsed heading', () => {
        const visible = getVisibleOutline(outline, new Set([1]))

        expect(visible.map((item) => item.text)).toEqual(['A', 'B', 'D', 'E'])
    })
})

