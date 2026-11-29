import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'
import { CompletionContext } from '@codemirror/autocomplete'

import {
    blockCompletionSource,
    blockIdCreatorFacet,
    blockLoaderFacet,
    noteSearchFacet,
    wikiLinkCompletionSource,
    wikiLinkFormatFacet
} from '@/features/editor/dom/wiki-link-completion'

import { WIKI_LINK_FORMATS } from '@/shared/constants/wiki-links'

const createView = (doc, extensions = [], cursor = doc.indexOf('|')) => {
    const text = doc.replace('|', '')

    return new EditorView({
        state: EditorState.create({
            doc: text,
            selection: { anchor: cursor },
            extensions
        })
    })
}

const complete = (source, view) => source(new CompletionContext(view.state, view.state.selection.main.head, false))

const applyOption = (view, result, option) => {
    option.apply(view, option, result.from, view.state.selection.main.head)
}

const searchWith = (matches) => noteSearchFacet.of({ current: jest.fn(async () => matches) })

describe('note link completion', () => {
    test('does nothing outside an opening wiki link', async () => {
        const view = createView('plain text|', [searchWith([{ id: 'a', title: 'Alpha' }])])

        expect(await complete(wikiLinkCompletionSource, view)).toBeNull()
    })

    test('does nothing without a note search', async () => {
        const view = createView('[[al|')

        expect(await complete(wikiLinkCompletionSource, view)).toBeNull()
    })

    test('searches with the lowercase query typed after the brackets', async () => {
        const search = jest.fn(async () => [])
        const view = createView('[[AL|', [noteSearchFacet.of({ current: search })])

        await complete(wikiLinkCompletionSource, view)

        expect(search).toHaveBeenCalledWith('al')
    })

    test('ranks titles that start with the query first', async () => {
        const view = createView('[[al|', [searchWith([
            { id: 'b', title: 'Big alpha' },
            { id: 'a', title: 'Alpha' }
        ])])

        const result = await complete(wikiLinkCompletionSource, view)

        expect(result.from).toBe(2)
        expect(result.options.map((option) => [option.label, option.boost])).toEqual([
            ['Big alpha', 0],
            ['Alpha', 1]
        ])
    })

    test('inserts the wiki link and reuses the auto closed brackets', async () => {
        const view = createView('see [[al|]] now', [searchWith([{ id: 'a', title: 'Alpha' }])])

        const result = await complete(wikiLinkCompletionSource, view)
        applyOption(view, result, result.options[0])

        expect(view.state.doc.toString()).toBe('see [[Alpha]] now')
        expect(view.state.selection.main.head).toBe('see [[Alpha]]'.length)
    })

    test('qualifies an ambiguous title with its folder and shows the folder', async () => {
        const view = createView('[[al|', [searchWith([
            { id: 'a', title: 'Alpha', path: 'work', ambiguous: true }
        ])])

        const result = await complete(wikiLinkCompletionSource, view)
        applyOption(view, result, result.options[0])

        expect(result.options[0].detail).toBe('work')
        expect(view.state.doc.toString()).toBe('[[work/Alpha|Alpha]]')
    })

    test('inserts a markdown link when that format is selected', async () => {
        const view = createView('[[al|', [
            searchWith([{ id: 'repo::Alpha.md', title: 'Alpha' }]),
            wikiLinkFormatFacet.of(WIKI_LINK_FORMATS.MARKDOWN)
        ])

        const result = await complete(wikiLinkCompletionSource, view)
        applyOption(view, result, result.options[0])

        expect(view.state.doc.toString()).toBe('[Alpha](wikilink://repo::Alpha.md)')
    })
})

describe('block link completion', () => {
    const blocks = {
        path: 'repo::Alpha.md',
        labeled: [{ id: 'abc123', preview: 'First block' }],
        unlabeled: [{ preview: 'Second block' }, { preview: 'Other text' }]
    }

    const withBlocks = (loaded = blocks, creator = jest.fn()) => [
        blockLoaderFacet.of({ current: jest.fn(async () => loaded) }),
        blockIdCreatorFacet.of({ current: creator })
    ]

    test('loads the blocks of the linked note and filters them by the query', async () => {
        const loader = jest.fn(async () => blocks)
        const view = createView('[[Alpha#^block|', [blockLoaderFacet.of({ current: loader })])

        const result = await complete(blockCompletionSource, view)

        expect(loader).toHaveBeenCalledWith('Alpha')
        expect(result.options.map((option) => option.label)).toEqual(['abc123', 'Second block'])
    })

    test('does nothing when the note has no blocks', async () => {
        const view = createView('[[Alpha#^|', withBlocks(null))

        expect(await complete(blockCompletionSource, view)).toBeNull()
    })

    test('links an existing block id and closes the link', async () => {
        const view = createView('[[Alpha#^|', withBlocks())

        const result = await complete(blockCompletionSource, view)
        applyOption(view, result, result.options[0])

        expect(view.state.doc.toString()).toBe('[[Alpha#^abc123]]')
        expect(view.state.selection.main.head).toBe('[[Alpha#^abc123]]'.length)
    })

    test('creates a new id for an unlabeled block and asks to write it into the note', async () => {
        const creator = jest.fn()
        const view = createView('[[Alpha#^|]]', withBlocks(blocks, creator))

        const result = await complete(blockCompletionSource, view)
        applyOption(view, result, result.options[1])

        const [{ id }] = creator.mock.calls[0]

        expect(id).not.toBe('abc123')
        expect(view.state.doc.toString()).toBe(`[[Alpha#^${id}]]`)
        expect(creator).toHaveBeenCalledWith({
            path: 'repo::Alpha.md',
            index: 0,
            preview: 'Second block',
            id
        })
    })
})
