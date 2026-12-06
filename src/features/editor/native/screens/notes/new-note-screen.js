import { useTranslation } from 'react-i18next'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useFocusEffect, useLocalSearchParams } from 'expo-router'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { NoteEditorScreen } from '@/features/editor/native/screens/notes/note-editor-screen'
import { RenameLinksDialog } from '@/features/editor/native/screens/notes/rename-links-dialog'

import { useAutosave } from '@/shared/hooks/use-autosave'
import { useNoteDraft } from '@/shared/hooks/use-note-draft'
import { useTitleCommit } from '@/shared/hooks/use-title-commit'
import { useNotes } from '@/shared/hooks/use-notes'
import { useWikiLinkRenameConfirm } from '@/shared/hooks/use-wiki-link-rename-confirm'
import { useRegisterCurrent } from '@/shared/hooks/use-current-note'
import { useRenamePaths } from '@/shared/hooks/use-rename-paths'
import { useRedirectWhenMissing } from '@/shared/hooks/use-redirect-when-missing'
import { useDefaultNoteFolder } from '@/shared/hooks/use-default-note-folder'
import {
    getNewNoteTitle,
    isDraftSaved,
    resolveNewNoteFolderPath,
    toSavedSnapshot
} from '@/shared/utils/note-draft'

import { EDITOR_MODES } from '@/shared/constants/editor-modes'

export const NewNoteScreen = () => {
    const { t } = useTranslation()
    const { notes, loading, saveNote, updateNote } = useNotes()
    const { renamePaths } = useRenamePaths()
    const { folderPath: targetFolderPath } = useLocalSearchParams()
    const { saveWithLinkCheck, ...renameDialogProps } = useWikiLinkRenameConfirm()
    const defaultFolderPath = useDefaultNoteFolder()

    const defaultFolderRef = useLatestRef(defaultFolderPath)

    const isSaved = useRef(false)
    const pathRef = useRef('')
    const notesRef = useRef(notes)
    const savedTitleRef = useRef('')
    const savedRef = useRef(null)
    const [autoTitle, setAutoTitle] = useState(null)

    const [path, setPath] = useState('')
    useRegisterCurrent(path)

    const {
        draft,
        title,
        setTitle,
        note,
        setNote,
        tags,
        properties,
        folderPath,
        setFolderPath,
        setFilename,
        invalidFrontmatter,
        rawFrontmatter,
        buildPayload
    } = useNoteDraft(pathRef)

    useEffect(() => {
        notesRef.current = notes
    }, [notes])

    const initDraftRef = useLatestRef(() => {
        const resolvedFolderPath = resolveNewNoteFolderPath({
            targetFolderPath,
            defaultFolderPath: defaultFolderRef.current
        })
        setFolderPath(resolvedFolderPath)

        const nextTitle = getNewNoteTitle(notesRef.current, resolvedFolderPath, t('notes.untitled'))
        setAutoTitle(nextTitle)
        setTitle(nextTitle)
    })

    useEffect(() => {
        if (targetFolderPath !== undefined || isSaved.current) return

        setFolderPath(defaultFolderPath)
    }, [targetFolderPath, defaultFolderPath, setFolderPath])

    useFocusEffect(
        useCallback(() => initDraftRef.current(), [initDraftRef])
    )

    const applySaved = (saved) => {
        if (pathRef.current && pathRef.current !== saved.path) {
            renamePaths(pathRef.current, saved.path)
        }

        pathRef.current = saved.path
        setPath(saved.path)
        setFilename(saved.filename)
    }

    const { flush, runExclusive } = useAutosave(async () => {
        const content = { note, tags, properties, invalidFrontmatter, rawFrontmatter }

        if (!isSaved.current) {
            const payload = buildPayload(title)
            const saved = await saveNote(payload, folderPath)

            applySaved(saved)
            isSaved.current = true
            savedTitleRef.current = payload.title
            savedRef.current = toSavedSnapshot(content)
            return
        }

        if (isDraftSaved(content, savedRef.current)) return

        const snapshot = toSavedSnapshot(content)

        applySaved(await updateNote(buildPayload(savedTitleRef.current)))
        savedRef.current = snapshot
    }, [
        title,
        note,
        tags,
        properties,
        folderPath,
        invalidFrontmatter,
        rawFrontmatter
    ], {
        skip: autoTitle === null || (title === autoTitle && !note)
    })

    useRedirectWhenMissing({
        notes,
        loading,
        pathRef,
        runExclusive,
        isActive: () => isSaved.current
    })

    const { onTitleBlur, onRestoreVersion } = useTitleCommit({
        title,
        note,
        titleRef: savedTitleRef,
        canCommit: () => isSaved.current,
        setTitle,
        setNote,
        buildPayload,
        runExclusive,
        saveWithLinkCheck,
        applySaved
    })

    return (
        <>
            <NoteEditorScreen
                id={path}
                flush={flush}
                draft={draft}
                onTitleBlur={onTitleBlur}
                onRestoreVersion={onRestoreVersion}
                initialMode={EDITOR_MODES.LIVE}
            />

            <RenameLinksDialog {...renameDialogProps} />
        </>
    )
}
