import { repositoryEngine } from '@/shared/utils/repository-engine'

import { bootMark } from '@/shared/utils/boot-mark'
import { indexCoverage } from '@/shared/utils/index-coverage'
import { noteBodies } from '@/shared/utils/note-body'
import { joinPath } from '@/shared/utils/note-path'
import { bodyOf } from '@/shared/utils/note-body-of'
import { repositoryIdOf } from '@/shared/utils/folder-ids'
import { getAliases } from '@/shared/utils/wiki-links'

import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { LINK_INDEX_MIN_NOTES, LINK_INDEX_UNCOVERED_RATIO } from '@/shared/constants/link-index'

const getNames = (target) => (
    [target.title, ...getAliases(target)].filter((name) => typeof name === 'string' && name.trim())
)

export const createLinkIndex = ({
    coverage,
    backlinkCandidates,
    mentionCandidates,
    verifyBacklinks,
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

    const findBacklinks = async (target, notes, folderPathByNote) => {
        const startedAt = Date.now()
        const names = getNames(target)
        const pool = names.length
            ? await selectPool(notes, () => backlinkCandidates(repositoryIdOf(target.folderId), names, target.path))
            : null
        const candidates = pool ? notes.filter((note) => pool.has(note.path)) : notes

        const bodies = await loadBodies(candidates)
        const linking = new Set(await verifyBacklinks({ target, notes, folderPathByNote, candidates, bodies }))
        const backlinks = candidates.filter((note) => linking.has(note.path))

        bootMark(BOOT_MARKS.BACKLINKS, {
            candidates: candidates.length,
            backlinks: backlinks.length,
            ms: Date.now() - startedAt
        })

        return backlinks
    }

    return { findBacklinks, selectPool, mentionCandidates, loadBodies }
}

const verifyBacklinksNatively = ({ target, notes, folderPathByNote, candidates, bodies }) => (
    repositoryEngine.findBacklinkPaths(
        notes.map((note) => note.title || ''),
        notes.map(getAliases),
        notes.map((note) => note.path),
        Object.fromEntries(folderPathByNote),
        target.path,
        candidates.map((note) => note.path),
        candidates.map((note) => bodyOf(note, bodies))
    )
)

export const linkIndex = createLinkIndex({
    coverage: indexCoverage,
    backlinkCandidates: (repositoryId, names, path) => (
        repositoryEngine.findBacklinkCandidates(repositoryId, names, path)
    ),
    mentionCandidates: (repositoryId, terms) => repositoryEngine.findMentionCandidates(repositoryId, terms),
    verifyBacklinks: verifyBacklinksNatively,
    loadBodies: noteBodies.load
})
