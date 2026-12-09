import { HEADING_PATTERN } from '@/shared/constants/headings'
import { WIKI_LINK_ANCHOR_SEPARATOR, WIKI_LINK_PATTERN } from '@/shared/constants/wiki-links'
import { BLOCK_ANCHOR_PREFIX } from '@/shared/constants/block-refs'
import { LINE_BREAK_PATTERN, WHITESPACE_RUN_PATTERN } from '@/shared/constants/markdown-patterns'

import { getCodeRanges, isInsideRanges, mapOutsideCode } from '@/shared/utils/outside-code'
import { getVisibleTree, markChildren } from '@/shared/utils/collapsible-tree'
import { extractWikiLinkTexts } from '@/shared/utils/note-links'
import { resolveWikiLinks } from '@/shared/utils/wiki-links'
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

export const extractSection = (text, headingText) => {
    const headings = findHeadings(text)
    const name = normalizeHeading(headingText)
    const index = headings.findIndex((heading) => normalizeHeading(heading.text) === name)
    if (index === -1) return null

    const { level, from } = headings[index]
    const next = headings.slice(index + 1).find((heading) => heading.level <= level)

    return text.slice(from, next ? next.from : text.length).replace(LINE_BREAK_PATTERN, '\n').trim()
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

export const findHeadingRenames = (previous, next) => {
    const before = findHeadings(previous)
    const after = findHeadings(next)

    if (before.length !== after.length) return []

    return before.flatMap((heading, index) => {
        const current = after[index]
        const renamed = current.level === heading.level && current.text !== heading.text
        return renamed ? [{ from: heading.text, to: current.text }] : []
    })
}

export const renameHeadingLinks = (content, targetPath, renames, resolved) => {
    if (!content || !renames.length) return content

    const targets = new Map(renames.map(({ from, to }) => [normalizeHeading(from), to]))

    return mapOutsideCode(content, (segment) => segment.replace(WIKI_LINK_PATTERN, (match, linkText, alias) => {
        const { note, target, anchor } = resolved.get(linkText)
        if (note?.path !== targetPath || !anchor || anchor.startsWith(BLOCK_ANCHOR_PREFIX)) return match

        const renamed = targets.get(normalizeHeading(anchor))
        if (renamed === undefined) return match

        const link = `${target}${WIKI_LINK_ANCHOR_SEPARATOR}${renamed}`
        return alias === undefined ? `[[${link}]]` : `[[${link}|${alias}]]`
    }))
}

export const planHeadingRenames = ({ previous, next, path, notes, folderPathByNote }) => {
    const renames = findHeadingRenames(previous || '', next || '')
    if (!renames.length) return { renames, rewritten: null }

    const resolved = resolveWikiLinks(extractWikiLinkTexts(next), notes, folderPathByNote, path)
    const rewritten = renameHeadingLinks(next, path, renames, resolved)

    return { renames, rewritten: rewritten === next ? null : rewritten }
}
