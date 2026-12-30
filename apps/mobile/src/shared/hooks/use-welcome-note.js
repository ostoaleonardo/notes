import { useCallback } from 'react'

import { useStorage } from './use-storage'
import { useFileStorage } from './use-file-storage'

import { getWelcomeNote } from '@/shared/utils/welcome-note'
import { getUniqueFilename } from '@/shared/utils/note-filename'
import { composeNoteFile } from '@/shared/utils/note-file-content'
import { ROOT_FOLDER_PATH } from '@/shared/utils/folder-paths'

import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { STORAGE_BOOLEAN } from '@/shared/constants/storage-values'

export function useWelcomeNote() {
    const { getItem, setItem } = useStorage()
    const { scanMarkdownFiles, writeNoteFile } = useFileStorage()

    const seedWelcomeNote = useCallback(async (repositoryId) => {
        const alreadyCreated = await getItem(STORAGE_KEYS.WELCOME_NOTE_CREATED)
        if (alreadyCreated) return null

        await setItem(STORAGE_KEYS.WELCOME_NOTE_CREATED, STORAGE_BOOLEAN.TRUE)

        const { title, content } = getWelcomeNote()
        const names = (await scanMarkdownFiles(repositoryId, ROOT_FOLDER_PATH)).map((entry) => entry.name)
        const filename = getUniqueFilename(names, title, null)

        writeNoteFile(repositoryId, ROOT_FOLDER_PATH, filename, composeNoteFile({ tags: [] }, content))

        return filename
    }, [
        getItem,
        setItem,
        writeNoteFile,
        scanMarkdownFiles
    ])

    return { seedWelcomeNote }
}
