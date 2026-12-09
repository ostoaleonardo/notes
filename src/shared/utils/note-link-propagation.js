import { renameHeadingLinks } from '@/shared/utils/headings'
import { extractWikiLinkTexts } from '@/shared/utils/note-links'
import { linkIndex } from '@/shared/utils/link-index'
import { noteBodies } from '@/shared/utils/note-body'
import { planMovedNoteLinks, planWikiLinkRename, writeChangedNotes } from '@/shared/utils/note-operations'

export const createLinkPropagation = ({ latest, setNotes, fileStorage }) => {
    const applyLinkRewrite = async ({ renameNote, changedNotes }) => {
        const originals = new Map(latest().notes.map((note) => [note.path, note]))

        setNotes((prev) => prev.map(renameNote))

        const { failed, saved } = await writeChangedNotes(changedNotes, latest().folders, fileStorage)

        setNotes((prev) => prev.map((note) => {
            if (failed.includes(note.path)) return originals.get(note.path)

            return saved.has(note.path) ? { ...note, ...saved.get(note.path) } : note
        }))
    }

    const loadLinkingBodies = async (targetPath, notes) => {
        const target = notes.find((note) => note.path === targetPath)
        const linking = target
            ? await linkIndex.findBacklinks(target, notes, latest().folders[0]?.repositoryId)
            : notes

        return noteBodies.load(linking)
    }

    const propagateWikiLinkRename = async (targetPath, newTitle, notes, folderPathByNote) => (
        applyLinkRewrite(await planWikiLinkRename({
            targetPath,
            newTitle,
            notes,
            folderPathByNote,
            currentNotes: latest().notes,
            bodies: await loadLinkingBodies(targetPath, notes)
        }))
    )

    const propagateHeadingRename = async (targetPath, renames, notes, folderPathByNote) => (
        applyLinkRewrite(await planWikiLinkRename({
            targetPath,
            notes,
            folderPathByNote,
            currentNotes: latest().notes,
            bodies: await loadLinkingBodies(targetPath, notes),
            rewriteBodies: async (texts) => {
                const resolved = await linkIndex.resolveLinks(
                    texts.flatMap(extractWikiLinkTexts),
                    notes,
                    latest().folders[0]?.repositoryId,
                    targetPath
                )

                return texts.map((content) => renameHeadingLinks(content, targetPath, renames, resolved))
            }
        }))
    )

    const propagateNoteMove = async (note, destinationPath) => {
        const { notes, folderPathByNote } = latest()

        return applyLinkRewrite(await planMovedNoteLinks({
            note,
            destinationPath,
            notes,
            folderPathByNote,
            currentNotes: notes,
            bodies: await loadLinkingBodies(note.path, notes)
        }))
    }

    return { propagateWikiLinkRename, propagateHeadingRename, propagateNoteMove }
}
