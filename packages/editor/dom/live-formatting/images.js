import { Decoration } from '@codemirror/view'

import { collectMarks, isRangeSelected } from './utils'
import { ImageWidget, MissingFileWidget } from './widgets'

import { parseImageAlias } from '@notes/editor/shared/utils/image-size'
import { findHtmlImagePaths, getRelativeImagePath } from '@notes/editor/shared/utils/relative-image'

import { HTML_SOURCE_NODE_NAMES, IMAGE_NODE_NAMES } from '@notes/editor/dom/constants/markdown-live-formatting'
import { LEZER_NODES } from '@notes/editor/dom/constants/lezer-nodes'
import { ANGLE_URL_PATTERN, EMBED_LIVE_MEDIA_CLASS, EMBED_LIVE_PDF_CLASS } from '@notes/shared/constants/embeds'

const getImageUrl = (node, doc) => {
    const urlNode = node.getChild(LEZER_NODES.URL)

    return urlNode ? doc.sliceString(urlNode.from, urlNode.to).replace(ANGLE_URL_PATTERN, '$1') : ''
}

export const findRelativeImagePaths = (tree, doc) => {
    const names = []

    tree.iterate({
        enter: (node) => {
            if (HTML_SOURCE_NODE_NAMES.includes(node.name)) {
                names.push(...findHtmlImagePaths(doc.sliceString(node.from, node.to)))
                return
            }

            if (!IMAGE_NODE_NAMES.includes(node.name)) return

            const path = getRelativeImagePath(getImageUrl(node.node, doc))

            if (path) names.push(path)
        }
    })

    return names
}

export const decorateImage = (node, { doc, selection, ranges, mediaMap }) => {
    if (isRangeSelected(selection, node.from, node.to)) return true

    const marks = collectMarks(node.node)
    if (marks.length < 4) return true

    const rawUrl = getImageUrl(node.node, doc)
    const path = getRelativeImagePath(rawUrl)
    const resolved = mediaMap?.get(path ?? rawUrl)
    const { label, size } = parseImageAlias(doc.sliceString(marks[0].to, marks[1].from))
    const widget = path && resolved === null
        ? new MissingFileWidget(path)
        : new ImageWidget(resolved || rawUrl, label, size)

    ranges.push(Decoration.replace({ widget }).range(node.from, node.to))

    return true
}

export const imagesTheme = () => ({
    '.cm-live-image': { maxWidth: '100%', borderRadius: '8px', verticalAlign: 'bottom', margin: '0.4em 0' },
    [`.${EMBED_LIVE_MEDIA_CLASS}`]: { maxWidth: '100%', borderRadius: '8px', display: 'block', margin: '0.4em 0' },
    [`.${EMBED_LIVE_PDF_CLASS}`]: {
        maxWidth: '100%',
        overflow: 'hidden',
        borderRadius: '8px',
        margin: '0.4em 0',
        cursor: 'pointer'
    }
})
