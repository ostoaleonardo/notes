import { escapeHtml } from '@notes/shared/utils/wiki-links'
import { buildFileLinkUrl } from '@notes/shared/utils/file-links'
import { parseImageAlias } from './image-size'
import { buildIconMarkup } from '../../dom/utils/icon-mask'

import { OPEN_IN_NEW_FILLED_ICON_PATH } from '@notes/shared/constants/icon-paths'
import { FILE_LINK_CLASS, FILE_MISSING_CLASS } from '@notes/shared/constants/file-links'
import { WIKI_LINK_SCHEME, WIKI_LINK_ANCHOR_SEPARATOR } from '@notes/shared/constants/wiki-links'
import { fillTemplate } from '@notes/shared/utils/fill-template'
import {
    EMBED_ATTRIBUTE_TEMPLATE,
    EMBED_AUDIO_TEMPLATE,
    EMBED_BLOCK_TEMPLATE,
    EMBED_HEAD_TEMPLATE,
    EMBED_IMAGE_TEMPLATE,
    EMBED_MARKDOWN_IMAGE_TEMPLATE,
    EMBED_OPEN_LINK_TEMPLATE,
    EMBED_PDF_TEMPLATE,
    EMBED_VIDEO_TEMPLATE,
    FILE_MISSING_TEMPLATE
} from '@notes/editor/shared/constants/embed-html'
import { FILE_KINDS } from '@notes/shared/constants/file-types'
import {
    EMBED_CLASS,
    EMBED_OPEN_CLASS,
    EMBED_OPEN_ICON_SIZE,
    EMBED_PDF_CLASS,
    EMBED_PLAYER_PRELOAD,
    EMBED_TITLE_CLASS
} from '@notes/shared/constants/embeds'

const buildSize = (alias) => Object.entries(parseImageAlias(alias).size ?? {})
    .map(([name, value]) => fillTemplate(EMBED_ATTRIBUTE_TEMPLATE, { name, value }))
    .join('')

export const buildMediaHtml = ({ name, kind, page }, alias, url, { markdownImage = false } = {}) => {
    const src = escapeHtml(url)

    if (kind === FILE_KINDS.PDF) {
        return fillTemplate(EMBED_PDF_TEMPLATE, {
            href: buildFileLinkUrl(name),
            classes: `${FILE_LINK_CLASS} ${EMBED_PDF_CLASS}`,
            src,
            page,
            name: escapeHtml(name)
        })
    }

    if (kind === FILE_KINDS.AUDIO) {
        return fillTemplate(EMBED_AUDIO_TEMPLATE, { preload: EMBED_PLAYER_PRELOAD, src })
    }

    if (kind === FILE_KINDS.VIDEO) {
        return fillTemplate(EMBED_VIDEO_TEMPLATE, { preload: EMBED_PLAYER_PRELOAD, src, size: buildSize(alias) })
    }

    const sized = buildSize(alias)

    if (markdownImage && !sized) return fillTemplate(EMBED_MARKDOWN_IMAGE_TEMPLATE, { name, url })

    return fillTemplate(EMBED_IMAGE_TEMPLATE, { src, alt: escapeHtml(name), size: sized })
}

export const buildMissingFileHtml = (name) => fillTemplate(FILE_MISSING_TEMPLATE, {
    classes: `${FILE_LINK_CLASS} ${FILE_MISSING_CLASS}`,
    name: escapeHtml(name)
})

const buildOpenLink = (path, anchor) => {
    const suffix = anchor ? `${WIKI_LINK_ANCHOR_SEPARATOR}${encodeURIComponent(anchor)}` : ''

    return fillTemplate(EMBED_OPEN_LINK_TEMPLATE, {
        href: `${WIKI_LINK_SCHEME}${encodeURIComponent(path)}${suffix}`,
        className: EMBED_OPEN_CLASS,
        icon: buildIconMarkup(OPEN_IN_NEW_FILLED_ICON_PATH, EMBED_OPEN_ICON_SIZE)
    })
}

export const buildEmbedBlockHtml = ({ title, body, path, anchor, withOpenLink }) => {
    const head = fillTemplate(EMBED_HEAD_TEMPLATE, {
        titleClass: EMBED_TITLE_CLASS,
        title: escapeHtml(title),
        openLink: withOpenLink ? buildOpenLink(path, anchor) : ''
    })

    return fillTemplate(EMBED_BLOCK_TEMPLATE, { className: EMBED_CLASS, head, body })
}
