import { EditorState, StateEffect } from '@codemirror/state'
import { ensureSyntaxTree } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import { liveFormatting } from '../live-formatting/live-formatting'
import { mediaResolved, resolvedMediaField } from '../media-resolution'
import { wikiLink } from '@notes/shared/syntax/wiki-link'

const widgetsOf = (doc) => {
    const parsed = EditorState.create({
        doc,
        extensions: [markdown({ extensions: [GFM, wikiLink] }), resolvedMediaField]
    })

    ensureSyntaxTree(parsed, doc.length, 5000)

    const state = parsed.update({
        effects: [
            mediaResolved.of({ 'a.png': 'data:a', 'b.mp4': 'data:b' }),
            StateEffect.appendConfig.of(liveFormatting)
        ]
    }).state
    const widths = []

    state.field(liveFormatting).between(0, doc.length, (from, to, value) => {
        if (value.spec.widget) widths.push(value.spec.widget.toDOM().getAttribute('width'))
    })

    return widths
}

describe('live embed width', () => {
    test('sizes images and videos with the number after the pipe', () => {
        expect(widgetsOf('text\n\n![[a.png|120]]\n\n![[b.mp4|300]]')).toEqual(['120', '300'])
    })

    test('sizes a markdown image with a relative path and resolves it', () => {
        expect(widgetsOf('text\n\n![x|80](files/a.png)')).toEqual(['80'])
    })

    test('leaves the natural size without a numeric width', () => {
        expect(widgetsOf('text\n\n![[a.png]]\n\n![[a.png|caption]]')).toEqual([null, null])
    })
})
