import { repositoryEngine } from '@/shared/utils/repository-engine'

export const getSnippets = (content, { query, matchCase }, limit) => (
    JSON.parse(repositoryEngine.searchSnippets(query, matchCase, content, limit))
)

export const splitByRanges = (text, ranges) => {
    const parts = []
    let cursor = 0

    ranges.forEach(([start, end]) => {
        if (start > cursor) parts.push({ text: text.slice(cursor, start), match: false })
        parts.push({ text: text.slice(start, end), match: true })
        cursor = end
    })

    if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false })

    return parts
}
