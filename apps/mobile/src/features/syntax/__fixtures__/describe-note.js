import { extractWikiLinkTexts } from '@/shared/utils/note-links'
import { findInlineTags } from '@notes/shared/utils/inline-tags'
import { findHeadings } from '@notes/shared/utils/headings'
import { findAllBlocks } from '@notes/editor/shared/utils/block-refs'
import { extractEmbedImageNames } from '@/features/editor/native/utils/embeds'
import { extractProperties, parseFrontmatter, readFrontmatterTags } from '@notes/shared/utils/frontmatter'

const describeMetadata = (text) => {
    const { frontmatter, error, rawFrontmatter } = parseFrontmatter(text)

    return {
        tags: readFrontmatterTags(frontmatter),
        properties: extractProperties(frontmatter),
        invalidFrontmatter: error ? rawFrontmatter : null,
        rawFrontmatter: error ? null : rawFrontmatter ?? null
    }
}

export const describeNote = (text) => ({
    links: extractWikiLinkTexts(text),
    tags: findInlineTags(text),
    headings: findHeadings(text),
    blocks: findAllBlocks(text),
    embedImages: extractEmbedImageNames(text),
    metadata: describeMetadata(text)
})
