const {
    SEARCH_NODE_TYPES,
    SEARCH_OPERATORS
} = require('@/shared/constants/search-query')
const { parseSearchQuery } = require('./core-search-parser')

const REGEX_GLOBAL_FLAG = 'g'
const SNIPPET_ELLIPSIS = '\u2026'
const SNIPPET_LEAD_LENGTH = 40
const SNIPPET_MAX_LENGTH = 140
const TASK_OPERATORS = [SEARCH_OPERATORS.TASK, SEARCH_OPERATORS.TASK_TODO, SEARCH_OPERATORS.TASK_DONE]
const UNIT_OPERATORS = [SEARCH_OPERATORS.LINE, SEARCH_OPERATORS.BLOCK, SEARCH_OPERATORS.SECTION]

const SCOPED_OPERATORS = [
    SEARCH_OPERATORS.CONTENT,
    SEARCH_OPERATORS.MATCH_CASE,
    SEARCH_OPERATORS.IGNORE_CASE,
    ...UNIT_OPERATORS,
    ...TASK_OPERATORS
]

const caseOf = (node, sensitive) => {
    if (node.name === SEARCH_OPERATORS.MATCH_CASE) return true
    if (node.name === SEARCH_OPERATORS.IGNORE_CASE) return false

    return sensitive
}

const collect = (node, highlights, sensitive) => {
    if (node.type === SEARCH_NODE_TYPES.AND || node.type === SEARCH_NODE_TYPES.OR) {
        node.children.forEach((child) => collect(child, highlights, sensitive))
    } else if (node.type === SEARCH_NODE_TYPES.TEXT && node.value) {
        highlights.texts.push({ value: sensitive ? node.value : node.lower, sensitive })
    } else if (node.type === SEARCH_NODE_TYPES.REGEX) {
        highlights.regexes.push(sensitive ? node.regexes.sensitive : node.regexes.insensitive)
    } else if (
        node.type === SEARCH_NODE_TYPES.FILTER
        && node.argument
        && SCOPED_OPERATORS.includes(node.name)
    ) {
        collect(node.argument, highlights, caseOf(node, sensitive))
    }

    return highlights
}

const collectHighlights = (ast, matchCase = false) => collect(ast, { texts: [], regexes: [] }, matchCase)

const hasHighlights = ({ texts, regexes }) => texts.length > 0 || regexes.length > 0

const findRanges = (line, { texts, regexes }) => {
    const lower = line.toLowerCase()
    const ranges = []

    texts.forEach(({ value, sensitive }) => {
        const source = sensitive ? line : lower

        for (let index = source.indexOf(value); index !== -1; index = source.indexOf(value, index + value.length)) {
            ranges.push([index, index + value.length])
        }
    })

    regexes.forEach((regex) => {
        const global = new RegExp(regex.source, `${regex.flags}${REGEX_GLOBAL_FLAG}`)

        for (const match of line.matchAll(global)) {
            if (match[0]) ranges.push([match.index, match.index + match[0].length])
        }
    })

    return ranges.sort((a, b) => a[0] - b[0])
}

const mergeRanges = (ranges) => ranges.reduce((merged, range) => {
    const last = merged[merged.length - 1]

    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([...range])

    return merged
}, [])

const clip = (line, ranges) => {
    const trimmed = line.trim()
    const offset = line.indexOf(trimmed)
    const shifted = ranges.map(([start, end]) => [start - offset, end - offset])

    if (trimmed.length <= SNIPPET_MAX_LENGTH) return { text: trimmed, ranges: shifted }

    const first = shifted[0][0]
    const from = Math.max(0, first - SNIPPET_LEAD_LENGTH)
    const to = Math.min(trimmed.length, from + SNIPPET_MAX_LENGTH)
    const prefix = from > 0 ? SNIPPET_ELLIPSIS : ''
    const suffix = to < trimmed.length ? SNIPPET_ELLIPSIS : ''
    const moved = shifted
        .filter(([start, end]) => start >= from && end <= to)
        .map(([start, end]) => [start - from + prefix.length, end - from + prefix.length])

    return { text: `${prefix}${trimmed.slice(from, to)}${suffix}`, ranges: moved }
}

const getSnippets = (content, highlights, limit) => {
    if (!hasHighlights(highlights)) return []

    const snippets = []

    for (const line of content.split('\n')) {
        if (snippets.length >= limit) break

        const ranges = mergeRanges(findRanges(line, highlights))
        if (ranges.length > 0 && line.trim()) snippets.push(clip(line, ranges))
    }

    return snippets
}


const searchSnippets = (query, matchCase, content, limit) => {
    const highlights = collectHighlights(parseSearchQuery(query), matchCase)
    const snippets = getSnippets(content, highlights, limit).map(({ text, ranges }) => ({
        text,
        ranges: ranges
            .map(([start, end]) => [Math.max(0, start), Math.min(text.length, end)])
            .filter(([start, end]) => end > start)
    }))

    return JSON.stringify(snippets)
}

module.exports = { searchSnippets }
