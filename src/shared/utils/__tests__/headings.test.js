import {
    buildOutline,
    extractSection,
    findHeadingRenames,
    findHeadings,
    getVisibleOutline,
    normalizeHeading,
    planHeadingRenames,
    renameHeadingLinks
} from '../headings'
import { extractWikiLinkTexts } from '../note-links'
import { resolveWikiLinks } from '../wiki-links'

const target = { path: 'target', title: 'Plan' }
const notes = [target]

const rename = (content, renames) => renameHeadingLinks(
    content,
    'target',
    renames,
    resolveWikiLinks(extractWikiLinkTexts(content), notes, new Map(), 'target')
)

describe('find headings', () => {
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

describe('find heading renames', () => {
    test('pairs headings by position when the structure is unchanged', () => {
        const renames = findHeadingRenames('# A\n## Old\n', '# A\n## New\n')

        expect(renames).toEqual([{ from: 'Old', to: 'New' }])
    })

    test('returns nothing when a heading was added or removed', () => {
        expect(findHeadingRenames('# A\n', '# A\n## B\n')).toEqual([])
    })

    test('returns nothing when only the level changed', () => {
        expect(findHeadingRenames('# A\n', '## A\n')).toEqual([])
    })
})

describe('rename heading links', () => {
    const renames = [{ from: 'Old', to: 'New' }]

    test('rewrites links to the renamed heading of the target note', () => {
        const result = rename('See [[Plan#Old]] now', renames)

        expect(result).toBe('See [[Plan#New]] now')
    })

    test('keeps the alias', () => {
        const result = rename('[[Plan#old|the old one]]', renames)

        expect(result).toBe('[[Plan#New|the old one]]')
    })

    test('leaves links to other headings, blocks and notes untouched', () => {
        const content = '[[Plan#Other]] [[Plan#^old]] [[Elsewhere#Old]] [[Plan]]'

        expect(rename(content, renames)).toBe(content)
    })

    test('leaves links inside code untouched', () => {
        const content = '`[[Plan#Old]]`'

        expect(rename(content, renames)).toBe(content)
    })

    test('renames links to a heading of the same note', () => {
        const result = rename('[[#Old]] and ![[#old|alias]]', renames)

        expect(result).toBe('[[#New]] and ![[#New|alias]]')
    })

    test('leaves same-note links to other headings and blocks untouched', () => {
        const content = '[[#Other]] [[#^old]]'

        expect(rename(content, renames)).toBe(content)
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

describe('extract section', () => {
    const text = '# One\n\na\n\n## Sub\n\nb\n\n# Two\n\nc'

    test('extracts the right section from text with CRLF line endings using LF', () => {
        const crlf = '# One\r\nbody one\r\n## Two\r\nbody two\r\n# Three\r\nbody three'

        expect(extractSection(crlf, 'Two')).toBe('## Two\nbody two')
    })

    test('returns the heading through the next heading of the same level', () => {
        expect(extractSection(text, 'One')).toBe('# One\n\na\n\n## Sub\n\nb')
    })

    test('returns the last section through the end of the text', () => {
        expect(extractSection(text, 'Two')).toBe('# Two\n\nc')
    })

    test('returns null when the heading does not exist', () => {
        expect(extractSection(text, 'Three')).toBeNull()
    })

    test('ignores headings inside code blocks', () => {
        expect(extractSection('```\n# One\n```', 'One')).toBeNull()
    })
})

describe('plan heading renames', () => {
    test('rewrites self links when a heading of the saved note was renamed', () => {
        const plan = planHeadingRenames({
            previous: '# Plan\n## Old\n[[#Old]]\n',
            next: '# Plan\n## New\n[[#Old]]\n',
            path: 'target',
            notes,
            folderPathByNote: new Map()
        })

        expect(plan.renames).toEqual([{ from: 'Old', to: 'New' }])
        expect(plan.rewritten).toBe('# Plan\n## New\n[[#New]]\n')
    })

    test('returns no rewrite when no heading was renamed', () => {
        const plan = planHeadingRenames({
            previous: '# Plan\n',
            next: '# Plan\nmore text\n',
            path: 'target',
            notes,
            folderPathByNote: new Map()
        })

        expect(plan).toEqual({ renames: [], rewritten: null })
    })

    test('returns no rewrite when the content has no links to the renamed heading', () => {
        const plan = planHeadingRenames({
            previous: '## Old\n',
            next: '## New\n',
            path: 'target',
            notes,
            folderPathByNote: new Map()
        })

        expect(plan.renames).toHaveLength(1)
        expect(plan.rewritten).toBeNull()
    })
})
