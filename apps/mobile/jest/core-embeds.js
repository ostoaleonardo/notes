import { findHeadings, normalizeHeading } from '@notes/shared/utils/headings'
import { findBlocks } from '@notes/editor/shared/utils/block-refs'
import { mapOutsideCode } from '@notes/shared/utils/outside-code'
import { isFileLinkTarget } from '@notes/shared/utils/file-links'
import { bodyOf } from '@notes/shared/utils/note-body-of'
import { resolveWikiLink } from '@notes/shared/utils/wiki-links'

import { BLOCK_ANCHOR_PREFIX } from '@notes/shared/constants/block-refs'
import { LINE_BREAK_PATTERN } from '@notes/shared/constants/markdown-patterns'
import { EMBED_MAX_DEPTH, EMBED_PATTERN } from '@notes/shared/constants/embeds'

const extractSection = (text, headingText) => {
    const headings = findHeadings(text)
    const name = normalizeHeading(headingText)
    const index = headings.findIndex((heading) => normalizeHeading(heading.text) === name)
    if (index === -1) return null

    const { level, from } = headings[index]
    const next = headings.slice(index + 1).find((heading) => heading.level <= level)

    return text.slice(from, next ? next.from : text.length).replace(LINE_BREAK_PATTERN, '\n').trim()
}

const extractBlock = (text, id) => findBlocks(text).find((block) => block.id === id)?.text ?? null

export const extractSource = (text, anchor) => {
    if (!anchor) return text
    if (anchor.startsWith(BLOCK_ANCHOR_PREFIX)) return extractBlock(text, anchor.slice(1))

    return extractSection(text, anchor)
}

const embedTargets = (text) => {
    const targets = []

    mapOutsideCode(text, (segment) => {
        for (const match of segment.matchAll(EMBED_PATTERN)) {
            const target = match[1].trim()
            if (!isFileLinkTarget(target)) targets.push(target)
        }

        return segment
    })

    return targets
}

export const loadSources = (notes, selfPath, firstTargets, depth) => {
    const folders = new Map(notes.map((note) => [note.path, note.path.split('/').slice(0, -1).join('/')]))
    const sources = new Map()
    let targets = firstTargets

    for (let level = 0; level < depth; level += 1) {
        const next = []

        for (const target of new Set(targets)) {
            if (sources.has(target)) continue

            const { note, anchor } = resolveWikiLink(target, notes, folders, selfPath)
            if (!note || note.path === selfPath) continue

            const text = extractSource(bodyOf(note), anchor)
            if (text === null) continue

            sources.set(target, { target, path: note.path, title: note.title || '', anchor, text })
            next.push(...embedTargets(text))
        }

        targets = next
    }

    return sources
}

export const collectSources = (text, notes, selfPath) => (
    loadSources(notes, selfPath, embedTargets(text), EMBED_MAX_DEPTH)
)
