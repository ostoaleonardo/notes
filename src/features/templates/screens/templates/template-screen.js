import { useTranslation } from 'react-i18next'
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { router, useLocalSearchParams } from 'expo-router'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { EditorShell } from '@/features/editor/native/screens/notes/editor-shell'
import { TemplateEditorForm } from '@/features/templates/screens/templates/template-editor-form'
import { TemplateVariablesSheet } from '@/features/templates/screens/templates/template-variables-sheet'
import { LoadingOverlay } from '@/ui/layout'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { FormatTokenSheet } from '@/shared/components/format-token-sheet'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { useAutosave } from '@/shared/hooks/use-autosave'
import { useEditorChrome } from '@/shared/hooks/use-editor-chrome'
import { useRegisterCurrent } from '@/shared/hooks/use-current-note'
import { useRecentNotes } from '@/shared/hooks/use-recent-notes'
import { useFolders } from '@/shared/hooks/use-folders'
import { useTemplates } from '@/shared/hooks/use-templates'
import { useUtils } from '@/shared/hooks/use-utils'
import {
    joinTemplatePath,
    splitTemplatePath,
    templateFolderPath,
    toTemplatePath
} from '@/shared/utils/template-path'
import { toggleInSet } from '@/shared/utils/toggle-in-set'
import { useTitleCommit } from '@/shared/hooks/use-title-commit'
import { useVersionHistory } from '@/shared/hooks/use-version-history'

import { EDITOR_MODES } from '@/shared/constants/editor-modes'
import { ROUTES } from '@/shared/constants/routes'
import { TEMPLATE_SCOPE } from '@/shared/constants/toolbar'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { logError } from '@/shared/utils/log-error'

export const TemplateScreen = () => {
    const { t } = useTranslation()
    const { filename } = useLocalSearchParams()
    const { getTemplate, updateTemplate, deleteTemplate } = useTemplates()
    const { pinned, updatePinned } = useUtils()
    const { removeRecent } = useRecentNotes()
    const { activeRepository } = useFolders()

    const [loading, setLoading] = useState(true)
    const currentFilename = useRef(filename)
    const [versionFilename, setVersionFilename] = useState(() => splitTemplatePath(filename).base)
    const titleRef = useRef('')
    const originalContent = useRef('')

    const [name, setName] = useState('')
    const [content, setContent] = useState('')
    const [mode, setMode] = useState(EDITOR_MODES.LIVE)
    const [deleteDialogVisible, setDeleteDialogVisible] = useState(false)
    const [tokensVisible, setTokensVisible] = useState(false)
    const [variablesVisible, setVariablesVisible] = useState(false)

    useRegisterCurrent(toTemplatePath(
        joinTemplatePath(splitTemplatePath(filename).dir, versionFilename)
    ))

    const chrome = useEditorChrome()
    const { recentsSheet, searchSheet } = chrome

    const location = useMemo(() => (
        activeRepository
            ? { repositoryId: activeRepository.id, folderPath: templateFolderPath(filename) }
            : null
    ), [activeRepository, filename])

    const latestContent = useLatestRef({ filename: versionFilename, title: name, content })

    const onOpenTokens = useCallback(() => setTokensVisible(true), [])
    const onCloseTokens = useCallback(() => setTokensVisible(false), [])

    const onOpenVariables = useCallback(() => setVariablesVisible(true), [])
    const onCloseVariables = useCallback(() => setVariablesVisible(false), [])

    const editorActions = useMemo(() => ({
        onOpenTokens,
        onOpenVariables,
        onOpenRecents: recentsSheet.onOpen,
        onOpenSearch: searchSheet.onOpen
    }), [
        onOpenTokens,
        onOpenVariables,
        recentsSheet.onOpen,
        searchSheet.onOpen
    ])

    const onConfirmDelete = async () => {
        try {
            await deleteTemplate(currentFilename.current)

            const deletedPath = toTemplatePath(currentFilename.current)
            removeRecent(deletedPath)

            if (pinned.has(deletedPath)) updatePinned(toggleInSet(pinned, deletedPath))

            router.back()
        } catch (error) {
            logError(LOG_MESSAGES.ERROR_DELETING_TEMPLATE, error)
            showSnackbar(t('templates.delete.failed'))
        }
    }

    const onOpenDeleteDialog = useCallback(() => setDeleteDialogVisible(true), [])
    const onCloseDeleteDialog = useCallback(() => setDeleteDialogVisible(false), [])

    const toggleProps = useMemo(() => ({
        onOpenDeleteDialog
    }), [onOpenDeleteDialog])

    const loadTemplate = useEffectEvent((isCancelled) => {
        getTemplate(filename)
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_LOADING_TEMPLATE, error)
                if (!isCancelled()) showSnackbar(t('templates.load_failed'))
                return null
            })
            .then((template) => {
                if (isCancelled()) return

                if (!template) {
                    router.replace(ROUTES.HOME)
                    return
                }

                const displayName = t(`templates.names.${template.name}`, template.name)

                setName(displayName)
                setContent(template.content)
                titleRef.current = displayName
                originalContent.current = template.content

                setLoading(false)
            })
    })

    useEffect(() => {
        let cancelled = false
        loadTemplate(() => cancelled)
        return () => { cancelled = true }
    }, [filename])

    const { runExclusive } = useAutosave(async () => {
        if (content === originalContent.current) return

        currentFilename.current = await updateTemplate(currentFilename.current, { content })
        originalContent.current = content
    }, [content], { skip: loading })

    const { onTitleBlur, onRestoreVersion } = useTitleCommit({
        title: name,
        note: content,
        titleRef,
        canCommit: () => !!name.trim(),
        checksLinks: false,
        setTitle: setName,
        setNote: setContent,
        buildPayload: (title, note) => ({ title, note }),
        runExclusive,
        saveWithLinkCheck: async (payload) => ({
            savedNote: payload,
            path: await updateTemplate(currentFilename.current, {
                title: payload.title,
                content: payload.note
            })
        }),
        applySaved: ({ path }) => {
            currentFilename.current = path
            setVersionFilename(splitTemplatePath(path).base)
        },
        onSaved: (saved) => {
            originalContent.current = saved
        }
    })

    const versionHistory = useVersionHistory({ location, latestContent, onRestore: onRestoreVersion })

    const commitTitleOnLeave = useEffectEvent(() => {
        if (!loading) onTitleBlur()
    })

    useEffect(() => () => commitTitleOnLeave(), [])

    if (loading) return <LoadingOverlay />

    return (
        <EditorShell
            mode={mode}
            scope={TEMPLATE_SCOPE}
            chrome={chrome}
            onSetMode={setMode}
            actions={editorActions}
            toggleProps={toggleProps}
            versionHistory={versionHistory}
            sheets={(
                <>
                    {tokensVisible && <FormatTokenSheet onClose={onCloseTokens} />}

                    {variablesVisible && (
                        <TemplateVariablesSheet
                            onClose={onCloseVariables}
                            onInsert={chrome.onRunAction}
                        />
                    )}

                    <ConfirmDialog
                        visible={deleteDialogVisible}
                        title={t('templates.delete.title')}
                        message={t('templates.delete.message')}
                        confirmLabel={t('button.delete')}
                        onDismiss={onCloseDeleteDialog}
                        onConfirm={onConfirmDelete}
                    />
                </>
            )}
        >
            <TemplateEditorForm
                name={name}
                setName={setName}
                onNameBlur={onTitleBlur}
                content={content}
                setContent={setContent}
                action={chrome.action}
                mode={mode}
                onFocus={chrome.onFocus}
                onBlur={chrome.onBlur}
                onHistoryChange={chrome.onHistoryChange}
                searchQuery={chrome.search.searchQuery}
                replaceText={chrome.search.replaceText}
            />
        </EditorShell>
    )
}
