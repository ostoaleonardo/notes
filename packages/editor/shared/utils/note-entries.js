import { findAllBlocks, getBlockPreview } from '@notes/editor/shared/utils/block-refs'
import { getAliases } from '@notes/shared/utils/wiki-links'
import { bodyOf } from '@notes/shared/utils/note-body-of'

import { WIKI_LINK_SUGGESTION_LIMIT } from '@notes/shared/constants/wiki-links'

const blocksByPath = new Map()
const titleCountsByEntries = new WeakMap()

const areEntriesEqual = (a, b) => (
    a.id === b.id &&
    a.title === b.title &&
    a.path === b.path &&
    a.aliases.length === b.aliases.length &&
    a.aliases.every((alias, index) => alias === b.aliases[index])
)

export const getNoteBlocks = (note, bodies) => {
    const body = bodyOf(note, bodies)
    const cached = blocksByPath.get(note.path)
    if (cached?.body === body) return cached

    const { labeled, unlabeled } = findAllBlocks(body)
    const blocks = {
        body,
        labeled: labeled.map(({ id, text }) => ({ id, preview: getBlockPreview(text) })),
        unlabeled: unlabeled.map(({ text }) => ({ preview: getBlockPreview(text) }))
    }
    blocksByPath.set(note.path, blocks)
    return blocks
}

export const areNoteEntriesEqual = (previous, next) => (
    previous.length === next.length &&
    previous.every((entry, index) => areEntriesEqual(entry, next[index]))
)

export const buildNoteEntries = (notes, folderPathByNote) => (
    notes
        .filter((note) => note.title)
        .map((note) => ({
            id: note.path,
            title: note.title,
            aliases: getAliases(note),
            path: folderPathByNote.get(note.path) || ''
        }))
)

export const filterBlockSuggestions = (path, blocks, query) => {
    const normalizedQuery = query.toLowerCase()

    const labeled = blocks.labeled.filter(({ id, preview }) => (
        id.toLowerCase().includes(normalizedQuery) || preview.toLowerCase().includes(normalizedQuery)
    ))
    const unlabeled = blocks.unlabeled
        .map(({ preview }, index) => ({ preview, index, path }))
        .filter(({ preview }) => preview.toLowerCase().includes(normalizedQuery))

    return [...labeled, ...unlabeled]
}

const getTitleCounts = (entries) => {
    if (!titleCountsByEntries.has(entries)) {
        const counts = new Map()

        entries.forEach(({ title }) => {
            const key = title.toLowerCase()
            counts.set(key, (counts.get(key) || 0) + 1)
        })

        titleCountsByEntries.set(entries, counts)
    }

    return titleCountsByEntries.get(entries)
}

export const searchNoteEntries = (entries, query) => {
    const normalizedQuery = query.toLowerCase()
    const counts = getTitleCounts(entries)
    const seen = new Set()
    const starting = []
    const containing = []

    for (const { id, title, path } of entries) {
        const lowerTitle = title.toLowerCase()
        if (!lowerTitle.includes(normalizedQuery)) continue

        const key = `${lowerTitle}|${path.toLowerCase()}`
        if (seen.has(key)) continue
        seen.add(key)

        const match = { id, title, path, ambiguous: counts.get(lowerTitle) > 1 }
        const bucket = lowerTitle.startsWith(normalizedQuery) ? starting : containing
        bucket.push(match)
    }

    return [...starting, ...containing].slice(0, WIKI_LINK_SUGGESTION_LIMIT)
}
