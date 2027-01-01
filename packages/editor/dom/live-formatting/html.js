import { Decoration } from '@codemirror/view'

import { isRangeSelected } from './utils'
import { HtmlWidget } from './widgets'
import { renderMarkdownHtmlCached } from '@notes/editor/dom/utils/html-render-cache'
import { resolveHtmlImages } from '@notes/editor/shared/utils/relative-image'

import { HTML_BLOCK_NODE_NAMES } from '@notes/editor/dom/constants/markdown-live-formatting'
import { OPACITY, INLINE_CODE_STYLE, MONOSPACE_FONT_FAMILY } from '@notes/shared/constants/theme'
import { buildBorder } from '@notes/editor/dom/css-values'

export const decorateHtml = (node, { doc, selection, ranges, mediaMap }) => {
    if (isRangeSelected(selection, node.from, node.to)) return true

    if (HTML_BLOCK_NODE_NAMES.includes(node.name)) {
        const html = resolveHtmlImages(renderMarkdownHtmlCached(doc.sliceString(node.from, node.to)), mediaMap)
        const widget = new HtmlWidget(html, 'cm-live-block')
        ranges.push(Decoration.replace({ widget, block: true }).range(node.from, node.to))
        return true
    }

    ranges.push(Decoration.mark({ class: 'cm-live-inline-html' }).range(node.from, node.to))
    return true
}

export const htmlTheme = ({ colors, typography }) => ({
    '.cm-live-block': { display: 'block', overflowX: 'auto' },
    '.cm-live-block table': { borderCollapse: 'collapse' },
    '.cm-live-block th, .cm-live-block td': { border: buildBorder(colors.codeBackground), padding: '4px 8px' },
    '.cm-live-block code': { backgroundColor: colors.codeBackground, ...INLINE_CODE_STYLE, fontFamily: 'monospace' },
    '.cm-live-block img': { maxWidth: '100%', borderRadius: '8px' },
    '.cm-live-block a': { color: colors.accentText },
    '.cm-live-block h1, .cm-live-block h2, .cm-live-block h3, .cm-live-block h4, .cm-live-block h5, .cm-live-block h6': {
        fontWeight: 'bold', fontFamily: typography.headingFontFamily
    },
    '.cm-live-inline-html': { fontFamily: MONOSPACE_FONT_FAMILY, opacity: OPACITY.secondary }
})
