import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'
import { indexCoverage } from '@/shared/utils/index-coverage'
import { noteBodies } from '@/shared/utils/note-body'
import { joinPath } from '@/shared/utils/note-path'
import { getAliases } from '@/shared/utils/wiki-links'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { LINK_INDEX_MIN_NOTES, LINK_INDEX_UNCOVERED_RATIO } from '@/shared/constants/link-index'

export const createLinkIndex = ({
    coverage,
    mentionCandidates,
    findBacklinkPaths,
    loadBodies = async () => undefined
}) => {
    const selectPool = async (notes, fetchRefs) => {
        if (notes.length < LINK_INDEX_MIN_NOTES) return null

        const uncovered = notes.filter((note) => !coverage.isCovered(note))
        if (uncovered.length > notes.length * LINK_INDEX_UNCOVERED_RATIO) return null

        let refs = null

        try {
            refs = await fetchRefs()
        } catch {
            return null
        }

        if (!refs) return null

        const pool = new Set(uncovered.map((note) => note.path))
        refs.folderPaths.forEach((folderPath, index) => {
            pool.add(joinPath(folderPath, refs.filenames[index]))
        })

        return pool
    }

    const findBacklinks = async (target, notes, repositoryId) => {
        const startedAt = Date.now()
        const named = target.title !== undefined
        const overlay = notes
            .filter((note) => (note.path === target.path ? named : !coverage.isCovered(note)))
            .map((note) => (note.path === target.path ? target : note))

        if (named && !overlay.includes(target)) overlay.push(target)

        const linking = new Set(await findBacklinkPaths(repositoryId, overlay, target.path))
        const backlinks = notes.filter((note) => linking.has(note.path))

        bootMark(BOOT_MARKS.BACKLINKS, {
            overlay: overlay.length,
            backlinks: backlinks.length,
            ms: Date.now() - startedAt
        })

        return backlinks
    }

    return { findBacklinks, selectPool, mentionCandidates, loadBodies }
}

export const linkIndex = createLinkIndex({
    coverage: indexCoverage,
    mentionCandidates: (repositoryId, terms) => repositoryEngine.findMentionCandidates(repositoryId, terms),
    findBacklinkPaths: (repositoryId, overlay, targetPath) => repositoryEngine.findBacklinks(
        repositoryId,
        overlay.map((note) => note.title || ''),
        overlay.map(getAliases),
        overlay.map((note) => note.path),
        targetPath
    ),
    loadBodies: noteBodies.load
})
