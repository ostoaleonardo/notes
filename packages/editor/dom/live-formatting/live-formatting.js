import { EditorSelection, EditorState, Prec, StateField } from '@codemirror/state'
import { syntaxTree } from '@codemirror/language'
import { Decoration, EditorView } from '@codemirror/view'

import { applyZones, changedZones, selectionZones } from './decoration-zones'
import { decorationWindowController } from './decoration-window-controller'
import { becameParsed, decorationWindowField, isWindowMove } from './decoration-window'
import { overlapsAny, shiftRange } from './utils'
import { decorateInlineMark, inlineMarksTheme } from './inline-marks'
import { decorateHeading, headingsTheme } from './headings'
import { decorateLink, linksTheme } from './links'
import { decorateImage, imagesTheme } from './images'
import { decorateList, listsTheme } from './lists'
import { decorateBlockquote, blockquoteTheme } from './blockquote'
import { decorateCodeBlock, codeBlocksTheme } from './code-blocks'
import { decorateHorizontalRule, horizontalRuleTheme } from './horizontal-rule'
import { decorateHtml, htmlTheme } from './html'
import { decorateTable, tableTheme } from './table'
import { tableLabelsFacet } from './table-labels'
import { TableWidget } from './table-widget'
import { mathTheme } from './math'
import { liveMath } from './math-field'
import { decorateFootnotes, footnotesTheme } from './footnotes'
import { decorateBlockIds, blockIdsTheme } from './block-ids'
import { decorateExtraMarks, extraMarksTheme } from './extra-marks'
import { decorateCustomTasks, findCustomTaskRanges, customTasksTheme } from './custom-tasks'
import { findWikiLinkRanges, decorateWikiLinks, wikiLinksTheme } from './wiki-links'
import { linksReset, linksResolved, resolvedLinksField } from '@notes/editor/dom/link-resolution'
import { mediaResolved, resolvedMediaField } from '@notes/editor/dom/media-resolution'
import { noteEmbedField, noteEmbedsResolved } from '@notes/editor/dom/note-embed-resolution'

import { getBoundaryEdit } from '@notes/editor/dom/utils/table-boundary'

import {
    CODE_RANGE_NODE_NAMES,
    INLINE_MARK_NODE_NAMES,
    HEADING_NODE_NAMES,
    LINK_NODE_NAMES,
    IMAGE_NODE_NAMES,
    LIST_NODE_NAMES,
    BLOCKQUOTE_NODE_NAMES,
    CODE_BLOCK_NODE_NAMES,
    HORIZONTAL_RULE_NODE_NAMES,
    HTML_NODE_NAMES,
    NO_NOTE_EMBEDS,
    NO_RESOLVED_LINKS,
    NO_RESOLVED_MEDIA
} from '@notes/editor/dom/constants/markdown-live-formatting'
import { TABLE_BOUNDARY_INPUT_EVENTS, TABLE_END_LINE } from '@notes/editor/shared/constants/table'
import { LEZER_NODES } from '@notes/editor/dom/constants/lezer-nodes'

const isLinkResolutionChange = (tr) => (
    tr.effects.some((effect) => (
        [linksResolved, linksReset, mediaResolved, noteEmbedsResolved].some((type) => effect.is(type))
    ))
)

const NODE_HANDLERS = new Map([
    ...INLINE_MARK_NODE_NAMES.map((name) => [name, decorateInlineMark]),
    ...HEADING_NODE_NAMES.map((name) => [name, decorateHeading]),
    ...LINK_NODE_NAMES.map((name) => [name, decorateLink]),
    ...IMAGE_NODE_NAMES.map((name) => [name, decorateImage]),
    ...LIST_NODE_NAMES.map((name) => [name, decorateList]),
    ...BLOCKQUOTE_NODE_NAMES.map((name) => [name, decorateBlockquote]),
    ...CODE_BLOCK_NODE_NAMES.map((name) => [name, decorateCodeBlock]),
    ...HORIZONTAL_RULE_NODE_NAMES.map((name) => [name, decorateHorizontalRule]),
    ...HTML_NODE_NAMES.map((name) => [name, decorateHtml]),
    [LEZER_NODES.TABLE, decorateTable]
])

const collectDecorationRanges = (state, from, to) => {
    const ranges = []
    const doc = state.doc
    const offset = -from
    const selection = state.selection.main
    const localSelection = { from: selection.from + offset, to: selection.to + offset }
    const mediaMap = state.field(resolvedMediaField, false) ?? NO_RESOLVED_MEDIA
    const resolvedLinks = state.field(resolvedLinksField, false) ?? NO_RESOLVED_LINKS
    const noteEmbeds = state.field(noteEmbedField, false) ?? NO_NOTE_EMBEDS
    const tableLabels = state.facet(tableLabelsFacet)
    const codeRanges = []
    const text = doc.sliceString(from, to)
    const tree = syntaxTree(state)
    const wikiLinkRanges = findWikiLinkRanges(tree, text, from, to)
    const customTaskRanges = findCustomTaskRanges(tree, text, from, to)
    const textRanges = from === 0 ? ranges : []

    syntaxTree(state).iterate({
        from,
        to,
        enter: (node) => {
            if (CODE_RANGE_NODE_NAMES.includes(node.name)) {
                codeRanges.push({ from: node.from + offset, to: node.to + offset })
            }

            const isLink = LINK_NODE_NAMES.includes(node.name)
            if (isLink && overlapsAny(node.from + offset, node.to + offset, wikiLinkRanges)) return
            if (isLink && overlapsAny(node.from + offset, node.to + offset, customTaskRanges)) return

            const handler = NODE_HANDLERS.get(node.name)
            if (!handler) return

            if (handler(node, { doc, selection, ranges, mediaMap, resolvedLinks, tableLabels })) return false
        }
    })

    const localSource = { text, selection: localSelection, ranges: textRanges, codeRanges }

    decorateFootnotes(localSource)
    decorateBlockIds(localSource)
    decorateCustomTasks({ ...localSource, customTaskRanges })
    decorateExtraMarks(localSource)
    decorateWikiLinks({ ...localSource, wikiLinkRanges, resolvedLinks, mediaMap, noteEmbeds })

    return from === 0 ? ranges : ranges.concat(textRanges.map((range) => shiftRange(range, from)))
}

const buildLiveFormattingDecorations = (state) => {
    const { from, to } = state.field(decorationWindowField)

    return Decoration.set(collectDecorationRanges(state, from, to), true)
}

const guardTableBoundary = (field) => EditorState.transactionFilter.of((tr) => {
    if (!tr.docChanged || !TABLE_BOUNDARY_INPUT_EVENTS.some((event) => tr.isUserEvent(event))) return tr

    const edits = []
    tr.changes.iterChanges((from, to, fromB, toB, inserted) => {
        edits.push({ from, to, insert: inserted.toString() })
    })

    if (edits.length !== 1) return tr

    const tables = []
    tr.startState.field(field).between(edits[0].from, edits[0].to, (from, to, value) => {
        if (value.spec.widget instanceof TableWidget) tables.push({ from, to })
    })

    const edit = getBoundaryEdit(edits[0], tables)
    if (!edit) return tr

    return {
        changes: edit.changes,
        selection: EditorSelection.cursor(edit.cursor),
        userEvent: 'input',
        scrollIntoView: true
    }
})

const ensureLineAfterTable = (field) => EditorState.transactionFilter.of((tr) => {
    if (tr.docChanged || !tr.isUserEvent('select')) return tr

    const end = tr.startState.doc.length
    if (tr.newSelection.main.head !== end) return tr

    let endsWithTable = false
    tr.startState.field(field).between(end, end, (from, to, value) => {
        if (value.spec.widget instanceof TableWidget) endsWithTable = true
    })

    if (!endsWithTable) return tr

    return [tr, {
        changes: { from: end, insert: TABLE_END_LINE },
        selection: EditorSelection.cursor(end + TABLE_END_LINE.length),
        sequential: true
    }]
})

export { tableLabelsFacet }

export const liveFormatting = StateField.define({
    create: (state) => buildLiveFormattingDecorations(state),
    update: (decorations, tr) => {
        if (tr.reconfigured || isLinkResolutionChange(tr)) return buildLiveFormattingDecorations(tr.state)

        const before = tr.startState.field(decorationWindowField)
        const after = tr.state.field(decorationWindowField)

        if (isWindowMove(tr) || becameParsed(before, after)) return buildLiveFormattingDecorations(tr.state)

        if (tr.docChanged) {
            const zones = changedZones(tr, before, after)
            if (!zones) return buildLiveFormattingDecorations(tr.state)

            return applyZones(
                decorations.map(tr.changes),
                tr.state,
                zones,
                collectDecorationRanges,
                buildLiveFormattingDecorations,
                after
            )
        }

        if (!tr.selection) return decorations
        if (syntaxTree(tr.startState) !== syntaxTree(tr.state)) return buildLiveFormattingDecorations(tr.state)

        return applyZones(
            decorations,
            tr.state,
            selectionZones(tr),
            collectDecorationRanges,
            buildLiveFormattingDecorations,
            after
        )
    },
    provide: (field) => [
        Prec.highest(decorationWindowField),
        decorationWindowController,
        liveMath,
        EditorView.decorations.from(field),
        guardTableBoundary(field),
        ensureLineAfterTable(field),
        EditorView.atomicRanges.of((view) => view.state.field(field).update({
            filter: (_from, _to, value) => value.spec.widget instanceof TableWidget
        }))
    ]
})

export const buildLiveFormattingTheme = (theme) => ({
    ...inlineMarksTheme(theme),
    ...headingsTheme(theme),
    ...linksTheme(theme),
    ...imagesTheme(),
    ...listsTheme(theme),
    ...blockquoteTheme(theme),
    ...codeBlocksTheme(theme),
    ...horizontalRuleTheme(theme),
    ...htmlTheme(theme),
    ...tableTheme(theme),
    ...mathTheme(),
    ...footnotesTheme(theme),
    ...extraMarksTheme(theme),
    ...customTasksTheme(theme),
    ...blockIdsTheme(theme),
    ...wikiLinksTheme(theme)
})
