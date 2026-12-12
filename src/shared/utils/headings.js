import { HEADING_PATTERN } from '@/shared/constants/headings'
import { WHITESPACE_RUN_PATTERN } from '@/shared/constants/markdown-patterns'

import { getCodeRanges, isInsideRanges } from '@/shared/utils/outside-code'
import { getVisibleTree, markChildren } from '@/shared/utils/collapsible-tree'
import { splitLines } from '@/shared/utils/split-lines'

export const normalizeHeading = (text) => (
    text.normalize('NFC').replace(WHITESPACE_RUN_PATTERN, ' ').trim().toLowerCase()
)

export const findHeadings = (text) => {
    const codeRanges = getCodeRanges(text)

    const headings = []

    for (const { text: line, start: from } of splitLines(text)) {
        const inCode = isInsideRanges(codeRanges, from)
        const match = inCode ? null : HEADING_PATTERN.exec(line)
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
