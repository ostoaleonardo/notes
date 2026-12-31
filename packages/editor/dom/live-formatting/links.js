import { Decoration } from '@codemirror/view'

import { collectMarks, isRangeSelected } from './utils'

import { IMAGE_NODE_NAMES, LINK_NODE_NAMES } from '@notes/editor/dom/constants/markdown-live-formatting'
import { LEZER_NODES } from '@notes/editor/dom/constants/lezer-nodes'

export const linkNodeNames = LINK_NODE_NAMES

export const decorateLink = (node, { selection, ranges }) => {
    if (isRangeSelected(selection, node.from, node.to)) return true

    if (node.name === LEZER_NODES.AUTOLINK) {
        ranges.push(Decoration.mark({ class: 'cm-live-link' }).range(node.from, node.to))
        return true
    }

    const marks = collectMarks(node.node)
    if (marks.length < 2) return true

    ranges.push(Decoration.replace({}).range(marks[0].from, marks[0].to))
    if (marks[0].to < marks[1].from) {
        ranges.push(Decoration.mark({ class: 'cm-live-link' }).range(marks[0].to, marks[1].from))
    }

    if (marks.length >= 4) {
        ranges.push(Decoration.replace({}).range(marks[1].from, node.to))
    } else {
        const label = node.node.getChild(LEZER_NODES.LINK_LABEL)
        ranges.push(Decoration.replace({}).range(marks[1].from, label ? label.to : marks[1].to))
    }

    return !IMAGE_NODE_NAMES.some((name) => node.node.getChild(name))
}

export const linksTheme = ({ colors }) => ({
    '.cm-live-link': { color: colors.accentText, textDecoration: 'underline' }
})
