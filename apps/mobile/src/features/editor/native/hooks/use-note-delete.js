import { useCallback } from 'react'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { useMenuAction } from '@/shared/hooks/use-menu-action'
import { useNoteActions } from '@/shared/hooks/use-note-actions'
import { useSetting } from '@/shared/hooks/use-setting'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { logError } from '@notes/shared/utils/log-error'

export function useNoteDelete(id, busyRef) {
    const { t } = useTranslation()
    const { deleteNote } = useNoteActions()
    const [behavior] = useSetting(SETTING_KEYS.DELETE_BEHAVIOR)

    const dialog = useMenuAction()

    const onConfirm = useCallback(async () => {
        if (busyRef) busyRef.current = true

        try {
            await deleteNote(id)
            router.back()
        } catch (error) {
            if (busyRef) busyRef.current = false
            logError(LOG_MESSAGES.ERROR_DELETING_NOTE, error)
            showSnackbar(t('notes.delete.failed'))
        }
    }, [deleteNote, busyRef, id, t])

    return {
        visible: dialog.visible,
        behavior,
        onOpen: dialog.onOpen,
        onClose: dialog.onClose,
        onConfirm
    }
}
