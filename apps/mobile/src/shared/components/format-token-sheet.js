import { useCallback, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { FlatList } from 'react-native-gesture-handler'

import { Section } from '@/ui/section'
import { Typography } from '@/ui/typography'
import { ModalBottomSheet } from '@/ui/modal/modal-bottom-sheet'
import { SheetTitle } from '@/ui/modal/sheet-title'

import { useLanguage } from '@/shared/hooks/use-language'
import { useCopyToken } from '@/shared/hooks/use-copy-token'
import { TokenRow } from '@/shared/components/token-row'
import { formatDate } from '@/shared/utils/format-date'

import { FORMAT_TOKEN_GROUPS } from '@/shared/constants/format-tokens'
import { BOTTOM_GAP, SPACING } from '@notes/shared/constants/theme'
import { SHEET } from '@/ui/tokens/components'

const getGroupKey = (group) => group.key

export const FormatTokenSheet = ({ onClose }) => {
    const { t } = useTranslation()
    const { currentLanguage } = useLanguage()
    const ref = useRef(null)
    const { copied, onCopy } = useCopyToken()

    const renderGroup = useCallback(({ item }) => (
        <Section
            title={t(`format_tokens.groups.${item.key}`)}
            contentStyle={styles.rows}
        >
            {item.tokens.map((token) => (
                <TokenRow
                    key={token}
                    token={token}
                    example={formatDate(token, { language: currentLanguage })}
                    label={t('format_tokens.copy', { token })}
                    copied={copied === token}
                    onCopy={onCopy}
                />
            ))}
        </Section>
    ), [t, currentLanguage, copied, onCopy])

    return (
        <ModalBottomSheet
            ref={ref}
            presentOnMount
            onClose={onClose}
            enableDynamicSizing={false}
            snapPoints={SHEET.snapPoints.tall}
        >
            <SheetTitle>{t('format_tokens.title')}</SheetTitle>
            <FlatList
                data={FORMAT_TOKEN_GROUPS}
                keyExtractor={getGroupKey}
                renderItem={renderGroup}
                extraData={copied}
                initialNumToRender={2}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.list}
                ListHeaderComponent={(
                    <Typography variant='bodySmall'>
                        {t('format_tokens.note')}
                    </Typography>
                )}
            />
        </ModalBottomSheet>
    )
}

const styles = StyleSheet.create({
    list: {
        gap: SPACING.lg,
        paddingHorizontal: SPACING.lg,
        paddingBottom: BOTTOM_GAP
    },
    rows: {
        gap: SPACING.xxxs
    }
})
