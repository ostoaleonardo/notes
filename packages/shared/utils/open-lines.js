import {
    COMMENT_CLOSE,
    COMMENT_OPEN,
    FENCE_OPEN_PATTERN,
    MATH_FENCE,
    RAW_HTML_CLOSE_PATTERN,
    RAW_HTML_OPEN_PATTERN,
    REGION
} from '@notes/shared/constants/regions'
import { FRONTMATTER_REGEX } from '@notes/shared/constants/markdown-patterns'

import { splitLines } from '@notes/shared/utils/split-lines'

const isOddMathFence = (line) => line.split(MATH_FENCE).length % 2 === 0

const closesFence = (line, fence) => (
    new RegExp(`^[ \\t]{0,3}\\${fence[0]}{${fence.length},}[\`~]*[ \\t]*$`).test(line)
)

const openRegion = (line) => {
    const fence = FENCE_OPEN_PATTERN.exec(line)?.[1]
    if (fence) return { name: REGION.FENCE, fence }

    const comment = line.indexOf(COMMENT_OPEN)
    if (comment !== -1 && !line.includes(COMMENT_CLOSE, comment)) return { name: REGION.COMMENT }

    if (RAW_HTML_OPEN_PATTERN.test(line) && !RAW_HTML_CLOSE_PATTERN.test(line)) {
        return { name: REGION.RAW_HTML }
    }

    return isOddMathFence(line) ? { name: REGION.MATH } : null
}

const advance = (region, line) => {
    if (!region) return openRegion(line)

    switch (region.name) {
        case REGION.FENCE: return closesFence(line, region.fence) ? null : region
        case REGION.COMMENT: return line.includes(COMMENT_CLOSE) ? null : region
        case REGION.RAW_HTML: return RAW_HTML_CLOSE_PATTERN.test(line) ? null : region
        default: return isOddMathFence(line) ? null : region
    }
}

export const openLines = (text) => {
    const bodyStart = FRONTMATTER_REGEX.exec(text)?.[0].length ?? 0
    const lines = []
    let region = null

    for (const line of splitLines(text.slice(bodyStart))) {
        const wasOpen = !region

        region = advance(region, line.text)
        if (wasOpen) lines.push({ text: line.text, start: line.start + bodyStart })
    }

    return lines
}
