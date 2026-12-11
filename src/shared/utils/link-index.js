import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'
import { indexCoverage } from '@/shared/utils/index-coverage'
import { getAliases } from '@/shared/utils/wiki-links'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'

export const createLinkIndex = ({
    coverage,
    findBacklinkPaths,
    findMentionPaths,
    resolveLinkTexts,
    loadEmbedSources,
    collectEmbedSources,
    linkMentions
}) => {
    const overlayOf = (target, notes) => {
        const named = target.title !== undefined
        const overlay = notes
            .filter((note) => (note.path === target.path ? named : !coverage.isCovered(note)))
            .map((note) => (note.path === target.path ? target : note))

        if (named && !overlay.includes(target)) overlay.push(target)

        return overlay
    }

    const uncovered = (notes) => notes.filter((note) => !coverage.isCovered(note))

    const resolveLinks = async (texts, notes, repositoryId, selfPath) => {
        const unique = [...new Set(texts)]
        if (!unique.length) return new Map()

        const overlay = uncovered(notes)
        const byPath = new Map(notes.map((note) => [note.path, note]))
        const resolved = await resolveLinkTexts(repositoryId, overlay, selfPath, unique)

        return new Map(unique.map((text, index) => {
            const { path, target, anchor } = resolved[index]

            return [text, { note: path ? byPath.get(path) : undefined, target, anchor }]
        }))
    }

    const embedSources = async (texts, notes, repositoryId, selfPath) => {
        const unique = [...new Set(texts)]
        if (!unique.length) return new Map()

        const found = await loadEmbedSources(repositoryId, uncovered(notes), selfPath, unique)

        return new Map(unique.map((text, index) => [text, found[index] ?? null]))
    }

    const collectEmbeds = async (text, notes, repositoryId, selfPath) => {
        const found = await collectEmbedSources(repositoryId, uncovered(notes), selfPath, text)

        return new Map(found.map((source) => [source.target, source]))
    }

    const findMentions = async (target, notes, repositoryId) => {
        const overlay = overlayOf(target, notes)
        const mentioning = new Set(await findMentionPaths(repositoryId, overlay, target.path))

        return notes.filter((note) => mentioning.has(note.path))
    }

    const findBacklinks = async (target, notes, repositoryId) => {
        const startedAt = Date.now()
        const overlay = overlayOf(target, notes)

        const linking = new Set(await findBacklinkPaths(repositoryId, overlay, target.path))
        const backlinks = notes.filter((note) => linking.has(note.path))

        bootMark(BOOT_MARKS.BACKLINKS, {
            overlay: overlay.length,
            backlinks: backlinks.length,
            ms: Date.now() - startedAt
        })

        return backlinks
    }

    return { findBacklinks, findMentions, resolveLinks, embedSources, collectEmbeds, linkMentions }
}

export const linkIndex = createLinkIndex({
    coverage: indexCoverage,
    findBacklinkPaths: (repositoryId, overlay, targetPath) => repositoryEngine.findBacklinks(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        targetPath
    ),
    findMentionPaths: (repositoryId, overlay, targetPath) => repositoryEngine.findMentions(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        targetPath
    ),
    resolveLinkTexts: (repositoryId, overlay, selfPath, texts) => repositoryEngine.resolveLinks(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        selfPath ?? null,
        texts
    ),
    loadEmbedSources: (repositoryId, overlay, selfPath, texts) => repositoryEngine.embedSources(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        selfPath ?? null,
        texts
    ),
    collectEmbedSources: (repositoryId, overlay, selfPath, text) => repositoryEngine.collectEmbeds(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        selfPath ?? null,
        text
    ),
    linkMentions: (text, target) => repositoryEngine.linkMentions(
        text,
        target.title || '',
        getAliases(target)
    )
})
