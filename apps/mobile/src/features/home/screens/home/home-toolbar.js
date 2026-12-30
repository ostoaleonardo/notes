import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { RecentsButton } from '@/shared/components/app-bar/recents-button'
import { ToolbarSurface } from '@/ui/toolbar-surface'
import { IconButton } from '@/ui/button/icon-button'

import { Add } from '@/icons/add'
import { CalendarToday } from '@/icons/calendar-today'
import { Search } from '@/icons/search'
import { SPACING } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

export const HomeToolbar = ({
    onCreateNote,
    onOpenDailyNote,
    onOpenRecents,
    onOpenSearch,
    recentCount
}) => {
    const { t } = useTranslation()

    return (
        <ToolbarSurface>
            <View style={styles.row}>
                <IconButton
                    style={styles.button}
                    icon={Add}
                    label={t('notes.create')}
                    testID={TEST_IDS.HOME_CREATE_NOTE}
                    onPress={onCreateNote}
                />

                <IconButton
                    style={styles.button}
                    icon={CalendarToday}
                    label={t('drawer.daily_note')}
                    testID={TEST_IDS.HOME_DAILY_NOTE}
                    onPress={onOpenDailyNote}
                />

                <IconButton
                    style={styles.button}
                    icon={Search}
                    label={t('drawer.search')}
                    testID={TEST_IDS.HOME_SEARCH}
                    onPress={onOpenSearch}
                />

                <RecentsButton
                    onPress={onOpenRecents}
                    testID={TEST_IDS.HOME_RECENTS}
                    count={recentCount}
                    buttonStyle={styles.button}
                />
            </View>
        </ToolbarSurface>
    )
}

const styles = StyleSheet.create({
    button: {
        margin: SPACING.xxxs
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center'
    }
})
