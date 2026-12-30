import { LINE_BREAK_PATTERN } from '@notes/shared/constants/markdown-patterns'

export const splitLines = (text) => {
    const lines = []
    let start = 0

    for (const match of text.matchAll(LINE_BREAK_PATTERN)) {
        lines.push({ text: text.slice(start, match.index), start })
        start = match.index + match[0].length
    }

    lines.push({ text: text.slice(start), start })

    return lines
}
