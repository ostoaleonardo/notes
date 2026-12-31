import { EMBED_ALIAS_SEPARATOR, EMBED_SIZE_PATTERN } from '@notes/shared/constants/embeds'

export const parseImageAlias = (alias = '') => {
    const parts = alias.split(EMBED_ALIAS_SEPARATOR)
    const match = parts[parts.length - 1].trim().match(EMBED_SIZE_PATTERN)

    if (!match) return { label: alias, size: null }

    const [, width, height] = match

    return {
        label: parts.slice(0, -1).join(EMBED_ALIAS_SEPARATOR),
        size: height ? { width, height } : { width }
    }
}
