import katex from 'katex'
import { Decoration } from '@codemirror/view'

import { isRangeSelected, overlapsAny } from './utils'
import { HtmlWidget } from './widgets'

import { sanitizeHtml } from '@notes/shared/utils/sanitize-html'
import { BLOCK_MATH_PATTERN, INLINE_MATH_PATTERN, KATEX_RENDER_CACHE_LIMIT } from '@notes/editor/dom/constants/markdown-live-formatting'

const katexCache = new Map()

const renderKatex = (tex, displayMode) => {
    const key = `${displayMode}:${tex}`
    if (katexCache.has(key)) return katexCache.get(key)

    let html
    try {
        html = sanitizeHtml(katex.renderToString(tex, { throwOnError: false, displayMode }))
    } catch {
        html = null
    }

    if (katexCache.size >= KATEX_RENDER_CACHE_LIMIT) katexCache.delete(katexCache.keys().next().value)
    katexCache.set(key, html)

    return html
}

export const decorateMath = ({ text, selection, ranges, codeRanges }) => {
    const consumed = []
    const matches = []

    for (const match of text.matchAll(BLOCK_MATH_PATTERN)) {
        const from = match.index
        const to = from + match[0].length
        consumed.push({ from, to })
        matches.push({ from, to })

        if (overlapsAny(from, to, codeRanges) || isRangeSelected(selection, from, to)) continue

        const html = renderKatex(match[1].trim(), true)
        if (!html) continue

        const widget = new HtmlWidget(html, 'cm-live-math-block')
        ranges.push(Decoration.replace({ widget, block: true }).range(from, to))
    }

    for (const match of text.matchAll(INLINE_MATH_PATTERN)) {
        const from = match.index
        const to = from + match[0].length

        if (overlapsAny(from, to, codeRanges) || overlapsAny(from, to, consumed)) continue

        matches.push({ from, to })

        if (isRangeSelected(selection, from, to)) continue

        const html = renderKatex(match[1].trim(), false)
        if (!html) continue

        ranges.push(Decoration.replace({ widget: new HtmlWidget(html, 'cm-live-math-inline') }).range(from, to))
    }

    return matches
}

export const mathTheme = () => ({
    '.cm-live-math-block': { display: 'block', margin: '0.6em 0', textAlign: 'center', overflowX: 'auto' },
    '.cm-live-math-inline': { display: 'inline-block' }
})
