import { getMediaKind } from './embed-media'

import { URL_SCHEME_PATTERN } from '@notes/shared/constants/embeds'
import { FILE_KINDS } from '@notes/shared/constants/file-types'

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
