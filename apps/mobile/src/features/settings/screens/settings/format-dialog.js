import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Column } from '@expo/ui/jetpack-compose'
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers'

import { Dialog } from '@/ui/dialog'
import { DialogText } from '@/ui/dialog-text'
import { FilledButton } from '@/ui/button/filled-button'
import { TextButton } from '@/ui/button/text-button'
import { FilledTextField } from '@/ui/input/filled-text-field'

import { useLanguage } from '@/shared/hooks/use-language'
import { checkTitleFormat, formatDate } from '@/shared/utils/format-date'

import { CODE_INPUT_KEYBOARD } from '@/ui/tokens/components'
import { SPACING } from '@notes/shared/constants/theme'

const COLUMN_MODIFIERS = [fillMaxWidth()]
const COLUMN_ARRANGEMENT = { spacedBy: SPACING.sm }

export const FormatDialog = ({
    title,
    value,
    fallback,
    help,
    validate = false,
    onSave,
    onDismiss
}) => {
    const { t } = useTranslation()
    const { currentLanguage } = useLanguage()
    const [draft, setDraft] = useState(value)

    const issue = validate ? checkTitleFormat(draft, currentLanguage) : ''
    const preview = formatDate(draft, { language: currentLanguage, fallback })

    return (
        <Dialog
            visible
            title={title}
            onDismiss={onDismiss}
            dismiss={(
                <TextButton onPress={onDismiss}>
                    {t('button.cancel')}
                </TextButton>
            )}
            confirm={(
                <FilledButton
                    disabled={Boolean(issue)}
                    onPress={() => onSave(draft.trim())}
                >
                    {t('button.update')}
                </FilledButton>
            )}
        >
            <Column
                modifiers={COLUMN_MODIFIERS}
                verticalArrangement={COLUMN_ARRANGEMENT}
            >
                <FilledTextField
                    autoFocus
                    multiline={false}
                    value={draft}
                    placeholder={fallback}
                    keyboardOptions={CODE_INPUT_KEYBOARD}
                    onChangeText={setDraft}
                />
                <DialogText
                    tone='secondary'
                    small
                >
                    {help}
                </DialogText>
                <DialogText
                    tone='secondary'
                    small
                >
                    {issue ? t(`settings.format.error.${issue}`) : t('settings.format.preview', { value: preview })}
                </DialogText>
            </Column>
        </Dialog>
    )
}
