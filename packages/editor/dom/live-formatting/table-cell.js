import { renderInlineHtml } from '@notes/editor/shared/markdown-dom-render-html'
import { missingWikiLinkDetails, splitAnchor } from '@notes/shared/utils/wiki-links'

import { CELL_REFERENCE_OPENINGS } from '@notes/editor/dom/constants/table-widget'
import { TABLE_ESCAPED_PIPE_PATTERN } from '@notes/shared/constants/markdown-patterns'
import { TABLE_PIPE } from '@notes/editor/shared/constants/table'

export const hasCellReferences = (source) => (
    CELL_REFERENCE_OPENINGS.some((opening) => source.includes(opening))
)

const toLinkDetails = (linkText, resolvedLinks) => {
    if (resolvedLinks.get(linkText) === false) return missingWikiLinkDetails(linkText)

    const { target, anchor } = splitAnchor(linkText) ?? { target: linkText, anchor: '' }

    return { path: target || linkText, target, anchor }
}

export const renderTableCell = (raw, { mediaMap, resolvedLinks }) => (
    renderInlineHtml(raw.replace(TABLE_ESCAPED_PIPE_PATTERN, TABLE_PIPE), {
        embedMedia: mediaMap,
        wikiResolved: { get: (linkText) => toLinkDetails(linkText, resolvedLinks) }
    })
)
