import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { useBottomSheet } from '@/shared/hooks/use-bottom-sheet'
import { useTemplates } from '@/shared/hooks/use-templates'
import { useTemplatesList } from '@/shared/hooks/use-templates-list'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { TEMPLATE_INSERT_SEPARATOR } from '@/shared/constants/template-placeholders'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { attempt } from '@/shared/utils/attempt'

export function useNoteTemplates({ latestContent, setNote }) {
    const { t } = useTranslation()
    const { addTemplate } = useTemplates()
    const { templates, refresh } = useTemplatesList([], { immediate: false })

    const sheet = useBottomSheet()
    const { onOpen: openSheet, onClose: closeSheet } = sheet

    const onSelect = useCallback((content) => {
        setNote((prev) => (prev ? prev + TEMPLATE_INSERT_SEPARATOR + content : content))
        closeSheet()
    }, [setNote, closeSheet])

    const onSaveAsTemplate = useCallback(async () => {
        const { title, content } = latestContent.current

        const templateTitle = title.trim() || t('placeholder.title')
        const { error } = await attempt(
            () => addTemplate(templateTitle, content),
            { log: LOG_MESSAGES.ERROR_SAVING_TEMPLATE }
        )

        if (error) {
            showSnackbar(t('templates.save.failed'))
            return
        }

        showSnackbar(t('templates.save.success'))
    }, [addTemplate, latestContent, t])

    const onOpen = useCallback(() => {
        refresh()
        openSheet()
    }, [refresh, openSheet])

    return {
        sheet,
        templates,
        onOpen,
        onSelect,
        onSaveAsTemplate
    }
}
