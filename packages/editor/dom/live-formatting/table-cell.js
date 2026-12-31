import { renderInlineHtml } from '@notes/editor/shared/markdown-dom-render-html'
import { missingWikiLinkDetails, splitAnchor } from '@notes/shared/utils/wiki-links'

import { MARKDOWN_IMAGE_OPENING } from '@notes/shared/constants/embeds'
import { WIKI_LINK_OPENING } from '@notes/shared/constants/wiki-links'
import { TABLE_ESCAPED_PIPE_PATTERN } from '@notes/shared/constants/markdown-patterns'
import { TABLE_PIPE } from '@notes/editor/shared/constants/table'

export const NO_CELL_REFERENCES = { mediaMap: new Map(), resolvedLinks: new Map() }

export const hasCellReferences = (source) => (
    source.includes(WIKI_LINK_OPENING) || source.includes(MARKDOWN_IMAGE_OPENING)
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
