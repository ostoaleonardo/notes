const { CORE_SCHEMA, dump } = require('js-yaml')
const {
    extractProperties,
    parseFrontmatter,
    readFrontmatterTags
} = require('@notes/shared/utils/frontmatter')
const { FRONTMATTER_REGEX } = require('@notes/shared/constants/markdown-patterns')

const isEmptyFrontmatter = ({ tags, properties, invalidFrontmatter }) => (
    invalidFrontmatter == null &&
    !tags?.length &&
    Object.keys(properties || {}).length === 0
)

const isSameFrontmatter = (rawFrontmatter, tags, properties) => {
    const { frontmatter, error } = parseFrontmatter(`---\n${rawFrontmatter}\n---\n`)
    if (error) return false

    return (
        JSON.stringify(readFrontmatterTags(frontmatter)) === JSON.stringify(tags || []) &&
        JSON.stringify(extractProperties(frontmatter)) === JSON.stringify(properties || {})
    )
}

const buildNoteFileContent = (
    { tags, properties, invalidFrontmatter = null, rawFrontmatter = null },
    body
) => {
    const reuseRaw = rawFrontmatter != null && isSameFrontmatter(rawFrontmatter, tags, properties)

    if (!reuseRaw && isEmptyFrontmatter({ tags, properties, invalidFrontmatter }) && !FRONTMATTER_REGEX.test(body)) {
        return body
    }

    let frontmatter
    if (invalidFrontmatter != null) frontmatter = `${invalidFrontmatter}\n`
    else if (reuseRaw) frontmatter = `${rawFrontmatter}\n`
    else frontmatter = dump(tags?.length ? { ...properties, tags } : { ...properties }, { schema: CORE_SCHEMA })

    return `---\n${frontmatter}---\n\n${body}`
}

const decomposeNoteFileContent = (content) => {
    const { frontmatter, body, error, rawFrontmatter } = parseFrontmatter(content)

    if (error) {
        return { body, tags: null, properties: null, invalidFrontmatter: rawFrontmatter, rawFrontmatter: null }
    }

    return {
        body,
        tags: readFrontmatterTags(frontmatter),
        properties: extractProperties(frontmatter),
        invalidFrontmatter: null,
        rawFrontmatter: rawFrontmatter ?? null
    }
}

module.exports = { buildNoteFileContent, decomposeNoteFileContent }
