import { getMediaKind } from './embed-media'
import { buildMissingFileHtml } from './embed-html'

import { URL_SCHEME_PATTERN } from '@notes/shared/constants/embeds'
import { FILE_KINDS } from '@notes/shared/constants/file-types'
import { HTML_IMG_TAG_PATTERN, HTML_SRC_ATTRIBUTE_PATTERN } from '@notes/shared/constants/markdown-patterns'

const decodePath = (url) => {
    try {
        return decodeURIComponent(url)
    } catch {
        return url
    }
}

export const getRelativeImagePath = (url) => {
    if (!url || URL_SCHEME_PATTERN.test(url)) return null

    const path = decodePath(url)

    return getMediaKind(path) === FILE_KINDS.IMAGE ? path : null
}

const getHtmlImagePath = (tag) => getRelativeImagePath(tag.match(HTML_SRC_ATTRIBUTE_PATTERN)?.[3])

export const findHtmlImagePaths = (html) => (
    (html.match(HTML_IMG_TAG_PATTERN) ?? []).map(getHtmlImagePath).filter(Boolean)
)

export const resolveHtmlImages = (html, media) => html.replace(HTML_IMG_TAG_PATTERN, (tag) => {
    const path = getHtmlImagePath(tag)
    const url = path ? media?.get(path) : undefined

    if (url === null) return buildMissingFileHtml(path)
    if (!url) return tag

    return tag.replace(HTML_SRC_ATTRIBUTE_PATTERN, (_, name, quote) => `${name}${quote}${url}${quote}`)
})
