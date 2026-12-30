import { HEADING_PATTERN } from '@notes/shared/constants/headings'
import { WHITESPACE_RUN_PATTERN } from '@notes/shared/constants/markdown-patterns'

import { openLines } from '@notes/shared/utils/open-lines'
import { getVisibleTree, markChildren } from '@notes/shared/utils/collapsible-tree'

export const normalizeHeading = (text) => (
    text.normalize('NFC').replace(WHITESPACE_RUN_PATTERN, ' ').trim().toLowerCase()
)

export const findHeadings = (text) => {
    const headings = []

    for (const { text: line, start: from } of openLines(text)) {
        const match = HEADING_PATTERN.exec(line)
        if (match) headings.push({ level: match[1].length, text: match[2].trim(), from })
    }

    return headings
}

export const buildOutline = (headings) => {
    const stack = []

    const items = headings.map((heading, index) => {
        while (stack.length && stack[stack.length - 1] >= heading.level) stack.pop()

        const item = { ...heading, index, depth: stack.length }
        stack.push(heading.level)
        return item
    })

    return markChildren(items)
}

const getHeadingKey = (item) => item.index

export const getVisibleOutline = (items, collapsed) => getVisibleTree(items, collapsed, getHeadingKey)
