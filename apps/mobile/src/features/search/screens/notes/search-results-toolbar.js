import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { ButtonGroup } from '@/ui/button/button-group'
import { Typography } from '@/ui/typography'
import { ProgressBar } from '@/ui/progress-bar'
import { DrawerSortMenu } from '@/features/drawer/components/drawer/drawer-sort-menu'

import { Check } from '@/ui/icons/check'
import { Add } from '@/icons/add'
import { Notes } from '@/icons/notes'
import { SortByAlpha } from '@/icons/sort-by-alpha'

import { CONTROL_TOUCH_INSET } from '@/ui/tokens/components'
import { SPACING } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const SearchResultsToolbar = ({
    count,
    progress,
    showProgress,
    sort,
    moreContext,
    isSaved,
    canSave,
    onChangeSort,
    onToggleMoreContext,
    onToggleSave
}) => {
    const { t } = useTranslation()

    const renderActions = useCallback((onOpenSort) => (
        <ButtonGroup
            buttons={[
                {
                    icon: Notes,
                    label: t('search.more_context'),
                    selected: moreContext,
                    testID: TEST_IDS.SEARCH_CONTEXT,
                    onPress: onToggleMoreContext
                },
                {
                    icon: isSaved ? Check : Add,
                    label: t(isSaved ? 'search.unsave' : 'search.save'),
                    selected: isSaved,
                    disabled: !canSave,
                    testID: TEST_IDS.SEARCH_SAVE,
                    onPress: onToggleSave
                },
                {
                    icon: SortByAlpha,
                    label: t('drawer.sort.title'),
                    testID: TEST_IDS.SEARCH_SORT,
                    onPress: onOpenSort
                }
            ]}
        />
    ), [
        t,
        moreContext,
        isSaved,
        canSave,
        onToggleMoreContext,
        onToggleSave
    ])

    return (
        <View>
            <View style={styles.container}>
                <View style={styles.summary}>
                    <Typography
                        variant='bodySmall'
                    >
                        {t('search.results', { count })}
                    </Typography>
                </View>

                <DrawerSortMenu
                    sort={sort}
                    onChange={onChangeSort}
                    renderAnchor={renderActions}
                />
            </View>

            <View
                style={[
                    styles.progress,
                    !showProgress && { opacity: 0 }
                ]}
            >
                <ProgressBar
                    progress={progress ?? 0}
                    indeterminate={progress === null}
                />
            </View>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        gap: SPACING.sm,
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: -CONTROL_TOUCH_INSET,
        paddingHorizontal: SPACING.lg
    },
    summary: {
        gap: SPACING.xs,
        alignItems: 'center',
        flexDirection: 'row'
    },
    progress: {
        position: 'absolute',
        top: '100%',
        left: SPACING.lg,
        right: SPACING.lg
    }
})
