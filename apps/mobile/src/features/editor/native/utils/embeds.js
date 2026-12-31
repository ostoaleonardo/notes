import { mapOutsideCode } from '@notes/shared/utils/outside-code'
import { isFileLinkTarget } from '@notes/shared/utils/file-links'
import { buildEmbedBlockHtml, buildMediaHtml } from '@notes/editor/shared/utils/embed-html'
import { parseEmbedMedia } from '@notes/editor/shared/utils/embed-media'
import { getRelativeImagePath } from '@notes/editor/shared/utils/relative-image'

import { FILE_KINDS } from '@notes/shared/constants/file-types'
import { PREVIEW_IMAGE_PATTERN } from '@notes/shared/constants/markdown-patterns'
import { EMBED_PATTERN, EMBED_MAX_DEPTH, MARKDOWN_IMAGE_OPENING } from '@notes/shared/constants/embeds'

const resolveRelativeImages = (value, getMediaUrl, notePath) => value.replace(
    PREVIEW_IMAGE_PATTERN,
    (match, alt, url) => {
        const path = getRelativeImagePath(url)
        const resolved = path && getMediaUrl(path, notePath)

        return resolved ? `![${alt}](${resolved})` : match
    }
)

const replaceEmbeds = (value, context, notePath, depth, visited) => mapOutsideCode(
    value,
    (segment) => resolveRelativeImages(segment, context.getMediaUrl, notePath).replace(
        EMBED_PATTERN,
        (match, linkText, alias) => {
            const target = linkText.trim()

            const media = parseEmbedMedia(target)

            if (media.kind) {
                const url = context.getMediaUrl(media.name, notePath)

                return (url && buildMediaHtml(media, alias, url, { markdownImage: true })) || match.slice(1)
            }

            if (isFileLinkTarget(target)) return match.slice(1)

            const source = context.sources.get(target)
            if (!source || depth >= EMBED_MAX_DEPTH || visited.has(source.path)) return match.slice(1)

            const body = replaceEmbeds(
                source.text,
                context,
                source.path,
                depth + 1,
                new Set([...visited, source.path])
            )

            return buildEmbedBlockHtml({
                title: source.title,
                body,
                path: source.path,
                anchor: source.anchor,
                withOpenLink: context.withOpenLink
            })
        }
    )
)

export const resolveEmbeds = (
    value,
    { sources = new Map(), getMediaUrl, selfPath, withOpenLink = false }
) => (
    !value.includes(MARKDOWN_IMAGE_OPENING) ? value : replaceEmbeds(
        value,
        { sources, getMediaUrl, withOpenLink },
        selfPath,
        0,
        new Set(selfPath ? [selfPath] : [])
    )
)

const extractEmbedNames = (value, accepts) => {
    if (!value.includes(MARKDOWN_IMAGE_OPENING)) return []

    const names = new Set()

    mapOutsideCode(value, (segment) => {
        for (const match of segment.matchAll(EMBED_PATTERN)) {
            const { name, kind } = parseEmbedMedia(match[1].trim())
            if (accepts(kind)) names.add(name)
        }

        for (const match of segment.matchAll(PREVIEW_IMAGE_PATTERN)) {
            const path = getRelativeImagePath(match[2])
            if (path && accepts(FILE_KINDS.IMAGE)) names.add(path)
        }

        return segment
    })

    return [...names]
}

export const extractEmbedImageNames = (value) => extractEmbedNames(value, (kind) => kind === FILE_KINDS.IMAGE)
