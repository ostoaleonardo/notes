import { useFolders } from '@/shared/hooks/use-folders'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { useStableCallback } from './use-stable-callback'
import { noteBodies } from '@/shared/utils/note-body'
import { useNotes } from '@/shared/hooks/use-notes'
import { getNoteBlocks } from '@/features/editor/shared/utils/note-entries'
import { resolveBlockTarget } from '@/features/editor/native/utils/note-link-lookup'

export function useBlockLoader(selfId) {
    const { getNote } = useNoteActions()
    const { notes } = useNotes()
    const { activeRepository } = useFolders()

    return useStableCallback(async (target) => {
        const path = await resolveBlockTarget(target, { notes, repositoryId: activeRepository.id })
        const note = path && getNote(path)
        if (!note?.path) return null

        const { labeled, unlabeled } = getNoteBlocks(note, await noteBodies.load([note]))

        return { path, labeled, unlabeled: path === selfId ? [] : unlabeled }
    })
}
