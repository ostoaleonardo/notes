import { useCallback } from 'react'
import { Linking } from 'react-native'
import { useTranslation } from 'react-i18next'

import { useAttachmentFiles } from '@/shared/hooks/use-attachment-files'
import { useMentionLinker } from './use-mention-linker'
import { useMissingNote } from '@/shared/hooks/use-missing-note'
import { useOpenFile } from '@/shared/hooks/use-open-file'
import { findFileByTarget } from '@/shared/utils/attachments'
import { getEditorPath } from '@/shared/utils/editor-path'
import { resolveLinkPress } from '@/features/editor/native/utils/link-press'
import { pushOnce } from '@/shared/utils/navigation'
import { logError } from '@notes/shared/utils/log-error'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { LINK_TYPES } from '@/features/editor/native/constants/link-types'
import { ROUTES } from '@/shared/constants/routes'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'

export function useEditorLinkHandlers({ id, onTagPress, onJumpToAnchor }) {
    const { t } = useTranslation()
    const missingNote = useMissingNote()
    const linkMention = useMentionLinker(id)
    const listFiles = useAttachmentFiles()
    const openFile = useOpenFile()

    const { setMissing } = missingNote

    const onLinkPress = useCallback(async (url) => {
        const link = resolveLinkPress(url)
        if (!link) return

        switch (link.type) {
            case LINK_TYPES.TAG:
                onTagPress?.(link.tag)
                break
            case LINK_TYPES.MISSING_NOTE:
                setMissing(link.missing)
                break
            case LINK_TYPES.NOTE:
                if (link.id === id && link.anchor) onJumpToAnchor(link.anchor)
                else pushOnce(getEditorPath(link.id, link.anchor))
                break
            case LINK_TYPES.LINK_MENTION:
                linkMention(link.path)
                break
            case LINK_TYPES.FILE:
                openFile(findFileByTarget(await listFiles(), link.target))
                break
            default:
                Linking.openURL(link.url).catch((error) => {
                    logError(LOG_MESSAGES.ERROR_OPENING_LINK, error)
                    showSnackbar(t('notes.link_open_failed'))
                })
        }
    }, [
        id,
        t,
        onJumpToAnchor,
        onTagPress,
        setMissing,
        linkMention,
        listFiles,
        openFile
    ])

    const onImagePress = useCallback((url) => pushOnce({
        pathname: ROUTES.IMAGE_VIEWER,
        params: { url: encodeURIComponent(url) }
    }), [])

    return { onLinkPress, onImagePress, missingNote }
}
