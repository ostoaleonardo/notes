import { parseEmbedMedia } from '@notes/editor/shared/utils/embed-media'
import { isEmbeddableMedia } from './media-size'

import { UNEMBEDDED_MEDIA_URL } from '@notes/shared/constants/embeds'
import { FILE_KINDS } from '@notes/shared/constants/file-types'

const isAllowed = (name, pdf) => pdf || parseEmbedMedia(name).kind !== FILE_KINDS.PDF

export const resolveEmbedMedia = async ({ names, pdf, loadMediaFinder, resolveUrl, cache }) => {
    const wanted = names.filter((name) => isAllowed(name, pdf))
    const findUri = wanted.length ? await loadMediaFinder() : null

    const resolved = new Map(await Promise.all(wanted.map(async (name) => {
        const uri = findUri(name)
        if (!uri) return [name, null]

        if (!cache.has(uri) && isEmbeddableMedia(name, uri)) cache.set(uri, await resolveUrl(uri))

        return [name, cache.get(uri) ?? UNEMBEDDED_MEDIA_URL]
    })))

    return Object.fromEntries(names.map((name) => [
        name,
        resolved.has(name) ? resolved.get(name) : UNEMBEDDED_MEDIA_URL
    ]))
}
