import { useRef } from 'react'
import { StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'

import { ModalBottomSheet } from '@/ui/modal/modal-bottom-sheet'
import { SheetGroup } from '@/ui/modal/sheet-group'
import { SheetTitle } from '@/ui/modal/sheet-title'
import { TokenRow } from '@/shared/components/token-row'

import { useCopyToken } from '@/shared/hooks/use-copy-token'
import { useRenderTemplate } from '@/shared/hooks/use-render-template'

import { TEMPLATE_VARIABLES } from '@/features/templates/constants/template-variables'

export const TemplateVariablesSheet = ({ onClose, onInsert }) => {
    const { t } = useTranslation()
    const renderTemplate = useRenderTemplate()
    const ref = useRef(null)
    const { copied, onCopy } = useCopyToken()

    const getExample = (key, token) => (
        key === 'title' ? t('templates.placeholders.title_example') : renderTemplate(token)
    )

    const onPressVariable = (action) => {
        onInsert(action)
        ref.current?.dismiss()
    }

    return (
        <ModalBottomSheet
            ref={ref}
            presentOnMount
            onClose={onClose}
            contentContainerStyle={styles.content}
        >
            <SheetTitle>{t('templates.variables')}</SheetTitle>
            <SheetGroup>
                {TEMPLATE_VARIABLES.map(({ key, token, action }) => (
                    <TokenRow
                        key={key}
                        token={token}
                        example={`${t(`markdown_action.${action}`)} · ${getExample(key, token)}`}
                        label={t('format_tokens.copy', { token })}
                        copied={copied === token}
                        onCopy={onCopy}
                        onPress={() => onPressVariable(action)}
                    />
                ))}
            </SheetGroup>
        </ModalBottomSheet>
    )
}

const styles = StyleSheet.create({
    content: {
        flex: 0
    }
})
