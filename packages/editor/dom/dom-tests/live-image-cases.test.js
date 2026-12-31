import { ensureSyntaxTree } from '@codemirror/language'
import { EditorState, StateEffect } from '@codemirror/state'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { liveFormatting } from '../live-formatting/live-formatting'
import { mediaResolved, resolvedMediaField } from '../media-resolution'
import { noteEmbedField, noteEmbedsResolved, renderNoteEmbeds } from '../note-embed-resolution'
import { wikiLink } from '@notes/shared/syntax/wiki-link'

const decorate = (text) => {
    const doc = `top\n\n${text}`
    const base = EditorState.create({
        doc,
        extensions: [markdown({ extensions: [GFM, wikiLink] }), resolvedMediaField, noteEmbedField]
    })
    ensureSyntaxTree(base, doc.length, 5000)
    const state = base.update({
        effects: [
            mediaResolved.of({ 'my pic.png': 'data:pic', 'no.png': null }),
            noteEmbedsResolved.of({ Child: '<p>child body</p>' }),
            StateEffect.appendConfig.of(liveFormatting)
        ]
    }).state
    const found = []
    state.field(liveFormatting).between(0, doc.length, (from, to, value) => {
        const dom = value.spec.widget?.toDOM?.({})
        found.push({ text: doc.slice(from, to), dom, className: value.spec.class })
    })

    return found
}

const sources = (found) => found
    .map(({ dom }) => (dom?.tagName === 'IMG' ? dom : dom?.querySelector?.('img'))?.getAttribute('src'))
    .filter(Boolean)

describe('images in live mode', () => {
    test('shows a path wrapped in angle brackets', () => {
        expect(sources(decorate('![a](<my pic.png>)'))).toEqual(['data:pic'])
    })

    test('shows the image inside a link', () => {
        expect(sources(decorate('[![a](my%20pic.png)](https://a.dev)'))).toEqual(['data:pic'])
    })

    test.each(['![[no.png|50]]', '![a](no.png)'])('shows a chip for the missing file in %s', (text) => {
        const chip = decorate(text).find(({ dom }) => dom).dom

        expect(chip.className).toBe('file-missing')
        expect(chip.textContent).toBe('no.png')
    })
})

describe('embedded note in live mode', () => {
    test('shows the note content when the embed has its own line', () => {
        const embed = decorate('![[Child]]').find(({ dom }) => dom)

        expect(embed.dom.textContent).toBe('child body')
    })

    test('stays a link inside a line of text', () => {
        expect(decorate('see ![[Child]] here').some(({ dom }) => dom)).toBe(false)
    })

    test('renders through the read pipeline', async () => {
        const services = {
            resolveLinks: async () => ({}),
            resolveMedia: async () => ({}),
            resolveLocalUrls: async () => ({}),
            loadEmbeds: async () => ({ Child: { title: 'Child', path: 'Child.md', anchor: '', text: 'hello' } })
        }
        const html = await renderNoteEmbeds(['Child'], services)

        expect(html.Child).toContain('hello')
    })
})
