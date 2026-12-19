import { StateField } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import { Decoration, EditorView } from '@codemirror/view'

import { decorateMath } from './math'
import { decorationWindowField, isWindowMove } from './decoration-window'
import { collectCodeRanges, isRangeSelected, shiftRange } from './utils'

import { MATH_DELIMITER } from '@/features/editor/dom/constants/markdown-live-formatting'

const buildMath = (state) => {
    const { from, to } = state.field(decorationWindowField)
    const tree = syntaxTree(state)
    const text = state.doc.sliceString(from, to)

    if (!text.includes(MATH_DELIMITER)) return { decorations: Decoration.none, matches: [], tree }

    const selection = state.selection.main
    const ranges = []
    const matches = decorateMath({
        text,
        selection: { from: selection.from - from, to: selection.to - from },
        ranges,
        codeRanges: collectCodeRanges(state, -from, from, to)
    })

    return {
        decorations: Decoration.set(ranges.map((range) => shiftRange(range, from)), true),
        matches: matches.map((match) => ({ from: match.from + from, to: match.to + from })),
        tree
    }
}

const selectionTouchesMath = (tr, matches) => [tr.startState.selection.main, tr.state.selection.main].some(
    (selection) => matches.some((match) => isRangeSelected(selection, match.from, match.to))
)

export const liveMath = StateField.define({
    create: buildMath,
    update: (value, tr) => {
        if (tr.docChanged || tr.reconfigured || isWindowMove(tr) || syntaxTree(tr.state) !== value.tree) {
            return buildMath(tr.state)
        }
        if (tr.selection && selectionTouchesMath(tr, value.matches)) return buildMath(tr.state)

        return value
    },
    provide: (field) => EditorView.decorations.from(field, (value) => value.decorations)
})
