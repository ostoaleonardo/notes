import { memo, useCallback } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { IconButton } from '@/ui/button/icon-button'
import { ToolbarSurface } from '@/ui/toolbar-surface'
import { Typography } from '@/ui/typography'

import { ArrowBack } from '@/icons/arrow-back'
import { ArrowForward } from '@/icons/arrow-forward'

import { FOCUS } from '@/shared/constants/connections'
import { SPACING } from '@notes/shared/constants/theme'

export const FocusPager = memo(({
    page,
    pages,
    onTurn
}) => {
    const { t } = useTranslation()

    const onPrevious = useCallback(() => onTurn(-1), [onTurn])
    const onNext = useCallback(() => onTurn(1), [onTurn])

    return (
        <ToolbarSurface>
            <View style={styles.row}>
                <IconButton
                    style={styles.button}
                    icon={ArrowBack}
                    label={t('connections.pager.previous')}
                    disabled={page === 0}
                    onPress={onPrevious}
                />

                <Typography styleProps={styles.label}>
                    {`${page + 1} / ${pages}`}
                </Typography>

                <IconButton
                    style={styles.button}
                    icon={ArrowForward}
                    label={t('connections.pager.next')}
                    disabled={page === pages - 1}
                    onPress={onNext}
                />
            </View>
        </ToolbarSurface>
    )
})

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    button: {
        margin: SPACING.xxxs
    },
    label: {
        minWidth: FOCUS.pagerLabelWidth,
        textAlign: 'center'
    }
})
