import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'
import { indexCoverage } from '@/shared/utils/index-coverage'
import { getAliases } from '@notes/shared/utils/wiki-links'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'

const pathIndexes = new WeakMap()

const pathIndexOf = (notes) => {
    let byPath = pathIndexes.get(notes)

    if (!byPath) {
        byPath = new Map(notes.map((note) => [note.path, note]))
        pathIndexes.set(notes, byPath)
    }

    return byPath
}

export const createLinkIndex = ({
    coverage,
    findBacklinkPaths,
    findMentionPaths,
    resolveLinkTexts,
    loadEmbedSources,
    collectEmbedSources,
    linkMentions,
    planHeadings,
    renameHeadingBodies,
    listOutgoing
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
        const byPath = pathIndexOf(notes)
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

    const planHeadingRenames = ({ previous, next, path, notes, repositoryId }) => (
        planHeadings(repositoryId, uncovered(notes), previous, next, path)
    )

    const renameHeadingLinks = async ({ targetPath, renames, bodies, paths, notes, repositoryId }) => {
        if (!bodies.length) return []

        return renameHeadingBodies(repositoryId, uncovered(notes), targetPath, renames, bodies, paths)
    }

    const findOutgoingLinks = ({ content, selfPath, notes, repositoryId }) => (
        listOutgoing(repositoryId, uncovered(notes), content, selfPath)
    )

    return {
        findBacklinks,
        findMentions,
        resolveLinks,
        embedSources,
        collectEmbeds,
        linkMentions,
        planHeadingRenames,
        renameHeadingLinks,
        findOutgoingLinks
    }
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
    ),
    planHeadings: async (repositoryId, overlay, previous, next, path) => {
        const { renames, rewritten } = await repositoryEngine.planHeadingRenames(
            repositoryId,
            overlay.map((note) => note.title || ''),
            overlay.map(getAliases),
            overlay.map((note) => note.path),
            previous || '',
            next || '',
            path
        )

        return { renames, rewritten: rewritten ?? null }
    },
    renameHeadingBodies: (repositoryId, overlay, targetPath, renames, bodies, paths) => (
        repositoryEngine.renameHeadingLinksInBodies(
            repositoryId,
            overlay.map((note) => note.title || ''),
            overlay.map(getAliases),
            overlay.map((note) => note.path),
            targetPath,
            renames.map(({ from, to }) => [from, to]),
            bodies,
            paths
        )
    ),
    listOutgoing: async (repositoryId, overlay, content, selfPath) => {
        const links = await repositoryEngine.outgoingLinks(
            repositoryId,
            overlay.map((note) => note.title || ''),
            overlay.map(getAliases),
            overlay.map((note) => note.path),
            content || '',
            selfPath
        )

        return links.map(({ key, path, title }) => ({ key, path: path ?? undefined, title }))
    }
})
