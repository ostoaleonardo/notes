import { useCallback, useMemo, useState } from 'react'

import { useNoteActions } from './use-note-actions'
import { useFolders } from './use-folders'
import { getEditorPath } from '@/shared/utils/editor-path'
import { getDate } from '@/shared/utils/date'
import { buildFolderPathById } from '@/shared/utils/note-path'
import { pushOnce } from '@/shared/utils/navigation'

export function useMissingNote() {
    const { saveNote } = useNoteActions()
    const { folders, activeFolderTree } = useFolders()

    const [missing, setMissing] = useState(null)

    const dismiss = useCallback(() => setMissing(null), [])

    const create = useCallback(async () => {
        const now = getDate()
        const folderPathById = buildFolderPathById(folders)

        const targetFolder = activeFolderTree.find((folder) => (
            (folderPathById.get(folder.id) || '') === missing.path
        ))

        const { path } = await saveNote({
            title: missing.title,
            note: '',
            tags: [],
            createdAt: now,
            updatedAt: now
        }, targetFolder?.id)

        pushOnce(getEditorPath(path))
    }, [
        missing,
        folders,
        activeFolderTree,
        saveNote
    ])

    return useMemo(
        () => ({ missing, setMissing, dismiss, create }),
        [missing, dismiss, create]
    )
}
