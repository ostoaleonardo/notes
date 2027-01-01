import { renderMarkdownHtml } from '@notes/editor/shared/markdown-dom-render-html'

import { HTML_RENDER_CACHE_LIMIT } from '@notes/editor/dom/constants/markdown-live-formatting'

const htmlCache = new Map()

export const renderMarkdownHtmlCached = (source) => {
    if (htmlCache.has(source)) return htmlCache.get(source)

    const html = renderMarkdownHtml(source)

    if (htmlCache.size >= HTML_RENDER_CACHE_LIMIT) htmlCache.delete(htmlCache.keys().next().value)
    htmlCache.set(source, html)

    return html
}
