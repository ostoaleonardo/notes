import { load } from 'js-yaml'

import { dedupeTags, isValidTagName, sanitizeTagName } from '@notes/shared/utils/tag-names'

import { FRONTMATTER_REGEX, TAG_SEPARATOR_PATTERN } from '@notes/shared/constants/markdown-patterns'
import { TAG_PROPERTY_KEYS } from '@notes/shared/constants/tags'

export const parseFrontmatter = (rawContent) => {
    const match = rawContent.match(FRONTMATTER_REGEX)
    if (!match) return { frontmatter: {}, body: rawContent, error: false, hasBlock: false }

    const body = rawContent.slice(match[0].length)
    const rawFrontmatter = match[1]

    if (!rawFrontmatter.trim()) return { frontmatter: {}, body, error: false, hasBlock: true, rawFrontmatter }

    try {
        const frontmatter = load(rawFrontmatter)
        if (!frontmatter || typeof frontmatter !== 'object' || Array.isArray(frontmatter)) {
            return { frontmatter: {}, body, error: true, hasBlock: true, rawFrontmatter }
        }

        return { frontmatter, body, error: false, hasBlock: true, rawFrontmatter }
    } catch {
        return { frontmatter: {}, body, error: true, hasBlock: true, rawFrontmatter }
    }
}

const toTagList = (value) => {
    if (Array.isArray(value)) return value
    if (typeof value === 'string') return value.split(TAG_SEPARATOR_PATTERN)
    return []
}

export const normalizeTags = (value) => {
    const names = toTagList(value)
        .filter((tag) => typeof tag === 'string' || typeof tag === 'number')
        .map((tag) => sanitizeTagName(String(tag)))
        .filter(isValidTagName)

    return dedupeTags(names)
}

export const readFrontmatterTags = (frontmatter) => (
    normalizeTags(TAG_PROPERTY_KEYS.flatMap((key) => toTagList(frontmatter[key])))
)

export const extractProperties = (frontmatter) => {
    const properties = { ...frontmatter }
    TAG_PROPERTY_KEYS.forEach((key) => delete properties[key])
    return properties
}
