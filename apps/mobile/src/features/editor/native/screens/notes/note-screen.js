import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { router, useLocalSearchParams } from 'expo-router'

import { NoteEditorScreen } from '@/features/editor/native/screens/notes/note-editor-screen'
import { LoadingOverlay } from '@/ui/layout'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'
import { RenameLinksDialog } from '@/shared/components/rename-links-dialog'

import { useAutosave } from '@/shared/hooks/use-autosave'
import { useNoteDraft } from '@/shared/hooks/use-note-draft'
import { useTitleCommit } from '@/shared/hooks/use-title-commit'
import { useTitleLinkWarning } from '@/shared/hooks/use-title-link-warning'
import { useNotes } from '@/shared/hooks/use-notes'
import { useWikiLinkRenameConfirm } from '@/shared/hooks/use-wiki-link-rename-confirm'
import { useCurrentNote, useRegisterCurrent } from '@/shared/hooks/use-current-note'
import { useFolders } from '@/shared/hooks/use-folders'
import { useRedirectWhenMissing } from '@/shared/hooks/use-redirect-when-missing'
import { useExternalNoteSync } from '@/features/editor/native/hooks/use-external-note-sync'
import { noteBodies } from '@/shared/utils/note-body'
import { openListedNote } from '@/features/editor/native/utils/open-listed-note'
import { prefetchReadIndex } from '@/features/editor/native/utils/read-index-cache'
import { useFileStorage } from '@/shared/hooks/use-file-storage'
import { loadFailureKey } from '@/shared/utils/load-failure-key'
import { linkIndex } from '@/shared/utils/link-index'
import { isDraftSaved, toDraft, toSavedSnapshot } from '@/shared/utils/note-draft'
import { logError } from '@notes/shared/utils/log-error'

import { ANCHOR_PARAM } from '@notes/shared/constants/block-refs'
import { ROUTES } from '@/shared/constants/routes'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export const NoteScreen = () => {
    const { t } = useTranslation()
    const { registerCurrent } = useCurrentNote()
    const params = useLocalSearchParams()
    const { slug } = params
    const anchor = params[ANCHOR_PARAM]
    const { loading: repositoriesLoading, activeRepository } = useFolders()
    const { saveWithLinkCheck, ...renameDialogProps } = useWikiLinkRenameConfirm()
    const warnTitleLinks = useTitleLinkWarning()
    const { openReadDocument } = useFileStorage()

    const {
        notes,
        folderPathByNote,
        getNote,
        findNote,
        updateNote,
        propagateHeadingRename,
        loading: notesLoading
    } = useNotes()

    const pathRef = useRef(slug)
    const [currentPath, setCurrentPath] = useState(slug)
    const isSavingRef = useRef(false)
    useRegisterCurrent(slug)

    const [loading, setLoading] = useState(true)
    const [initial] = useState(() => {
        const stored = notesLoading || repositoriesLoading ? null : getNote(slug)

        return stored && stored.note !== undefined ? toDraft(stored, t('notes.untitled')) : null
    })

    const {
        draft,
        update,
        title, setTitle,
        note, setNote,
        tags,
        properties,
        folderPath, setFolderPath,
        filename, setFilename,
        invalidFrontmatter,
        rawFrontmatter,
        buildPayload
    } = useNoteDraft(pathRef, initial ?? undefined)

    const savedTitleRef = useRef(null)
    const savedRef = useRef(null)

    const movedPathRef = useRef(null)

    const loadNote = useEffectEvent(async () => {
        const path = pathRef.current
        let opened

        try {
            opened = await openListedNote(findNote, path)
        } catch (error) {
            if (pathRef.current !== path) return

            logError(LOG_MESSAGES.ERROR_LOADING_NOTE, error)
            showSnackbar(t(loadFailureKey(error)))
            router.replace(ROUTES.HOME)
            return
        }

        if (pathRef.current !== path) return

        const { stored, body } = opened

        noteBodies.pin(stored, body)

        const loaded = toDraft(stored, t('notes.untitled'), body)

        prefetchReadIndex(loaded.note, openReadDocument)
        update(loaded)

        savedTitleRef.current = loaded.title
        savedRef.current = toSavedSnapshot(loaded)
        setLoading(false)
    })

    useEffect(() => {
        if (notesLoading || repositoriesLoading) return

        if (slug === movedPathRef.current) {
            movedPathRef.current = null
            return
        }

        loadNote()
    }, [
        slug,
        notesLoading,
        repositoriesLoading
    ])

    useExternalNoteSync({
        enabled: !loading,
        pathRef,
        isSavingRef,
        savedRef,
        savedTitleRef,
        content: { note, tags, properties, invalidFrontmatter, rawFrontmatter },
        update,
        folderPath,
        filename
    })

    const applySaved = (saved) => {
        if (saved.path !== pathRef.current) {
            pathRef.current = saved.path
            setCurrentPath(saved.path)
            setFilename(saved.filename)
            registerCurrent(saved.path)
            movedPathRef.current = saved.path
            router.setParams({ slug: saved.path })
        }
    }

    const onMoved = (moved) => {
        const { path } = moved
        pathRef.current = path
        setCurrentPath(path)
        setFilename(moved.filename)
        setFolderPath(moved.folderPath)
        registerCurrent(path)
        movedPathRef.current = path
        router.setParams({ slug: path })
    }

    const markSaved = (savedContent) => {
        const previous = savedRef.current.note
        const savedPath = pathRef.current

        savedRef.current = toSavedSnapshot({
            note: savedContent,
            tags,
            properties,
            invalidFrontmatter,
            rawFrontmatter
        })

        linkIndex
            .planHeadingRenames({
                previous,
                next: savedContent,
                path: savedPath,
                notes,
                repositoryId: activeRepository.id
            })
            .then(({ renames, rewritten }) => {
                if (renames.length) propagateHeadingRename(savedPath, renames, notes, folderPathByNote)
                if (rewritten) setNote((current) => (current === savedContent ? rewritten : current))
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_PLANNING_HEADING_RENAMES, error))
    }

    const noteExists = useMemo(() => notes.some((n) => n.path === currentPath), [notes, currentPath])

    const { flush, runExclusive } = useAutosave(async () => {
        if (isDraftSaved({ note, tags, properties, invalidFrontmatter, rawFrontmatter }, savedRef.current)) return

        const payload = buildPayload(savedTitleRef.current)

        isSavingRef.current = true

        await updateNote(payload)
            .then((saved) => {
                applySaved(saved)
                markSaved(note)
            })
            .finally(() => {
                isSavingRef.current = false
            })
    }, [
        note,
        tags,
        properties,
        folderPath,
        invalidFrontmatter,
        rawFrontmatter
    ], {
        skip: loading || !noteExists
    })

    useRedirectWhenMissing({
        notes,
        loading: notesLoading || repositoriesLoading,
        pathRef,
        runExclusive,
        isActive: () => !loading
    })

    const { onTitleBlur, onRestoreVersion } = useTitleCommit({
        title,
        content: note,
        titleRef: savedTitleRef,
        busyRef: isSavingRef,
        setTitle,
        setContent: setNote,
        buildPayload,
        runExclusive,
        save: saveWithLinkCheck,
        applySaved,
        beforeTitleBlur: warnTitleLinks,
        onSaved: markSaved
    })

    if (loading && !initial) return <LoadingOverlay />

    return (
        <>
            <NoteEditorScreen
                id={currentPath}
                flush={flush}
                busyRef={isSavingRef}
                onMoved={onMoved}
                draft={draft}
                onTitleBlur={onTitleBlur}
                onRestoreVersion={onRestoreVersion}
                anchor={anchor}
            />

            <RenameLinksDialog {...renameDialogProps} />
        </>
    )
}
