import { useTranslation } from 'react-i18next'

import { TextButton } from '@/ui/button/text-button'

import { NameDialog } from '@/features/drawer/components/name-dialog'

import { useHaptics } from '@/shared/hooks/use-haptics'
import { useSingleFlight } from '@/shared/hooks/use-single-flight'
import { useTemplates } from '@/shared/hooks/use-templates'

import { FEEDBACK_TYPES } from '@/shared/constants/feedback-types'
import { ROUTES } from '@/shared/constants/routes'
import { pushOnce } from '@/shared/utils/navigation'
import { pickImportFile } from '@/shared/utils/import-source'
import { attempt } from '@/shared/utils/attempt'
import { showImportError } from '@/shared/utils/show-import-error'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export const AddTemplate = ({
    visible,
    onDismiss,
    folder = ''
}) => {
    const { t } = useTranslation()
    const { vibrate } = useHaptics()
    const { addTemplate, importTemplate } = useTemplates()

    const onSubmit = async (name) => {
        const filename = await addTemplate(name, '', folder)
        pushOnce(ROUTES.EDIT_TEMPLATE + encodeURIComponent(filename))
    }

    const [onImport, importing] = useSingleFlight(async () => {
        const asset = await pickImportFile()
        if (!asset) return

        const { error } = await attempt(
            () => importTemplate(asset.uri, asset.name, folder),
            { log: LOG_MESSAGES.ERROR_IMPORTING_MARKDOWN_FILE }
        )

        if (error) {
            showImportError(t, error)
            return
        }

        onDismiss()
        vibrate(FEEDBACK_TYPES.SUCCESS)
    })

    const importAction = (
        <TextButton
            loading={importing}
            onPress={onImport}
        >
            {t('templates.import')}
        </TextButton>
    )

    return (
        <NameDialog
            title={t('templates.new')}
            visible={visible}
            onDismiss={onDismiss}
            onSubmit={onSubmit}
            busy={importing}
            secondaryAction={importAction}
        />
    )
}
