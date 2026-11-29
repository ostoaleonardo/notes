import { useCallback, useMemo, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { FlatList, ScrollView } from 'react-native-gesture-handler'
import { useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CreateNoteDialog } from '@/features/connections/screens/connections/create-note-dialog'
import { EntityRow } from '@/features/connections/screens/connections/entity-row'
import { HeroCard } from '@/features/connections/screens/connections/hero-card'
import { ButtonGroup } from '@/ui/button/button-group'
import { GroupedList, GroupSeparator } from '@/ui/grouped-list'
import { LoadingOverlay } from '@/ui/layout'
import { Typography } from '@/ui/typography'

import { useConnectionModel } from '@/shared/hooks/use-connection-model'
import { useDelayedValue } from '@/shared/hooks/use-delayed-value'
import { useDeferredReady } from '@/shared/hooks/use-deferred-ready'
import { useMissingNote } from '@/shared/hooks/use-missing-note'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { entityKey, entityTitle, summarizeConnections } from '@/shared/utils/connection-model'
import { getEditorPath } from '@/shared/utils/editor-path'
import { buildPendingRows } from '@/shared/utils/pending-rows'
import { pushOnce } from '@/shared/utils/navigation'

import { Link } from '@/icons/link'
import { LinkOff } from '@/icons/link-off'

import { ICON_TOGGLE } from '@/shared/constants/components'
import { CONNECTION_TYPES, PENDING_TABS, PENDING_TAB_PARAM } from '@/shared/constants/connections'
import { OPACITY, SPACING } from '@/shared/constants/theme'
import { TEST_IDS } from '@/shared/constants/test-ids'

const { NOTE } = CONNECTION_TYPES

const ConnectionsPendingContent = () => {
    const { t } = useTranslation()
    const { bottom } = useSafeAreaInsets()

    const loading = useNotesLoading()
    const model = useConnectionModel()
    const params = useLocalSearchParams()
    const missingNote = useMissingNote()
    const { setMissing } = missingNote

    const [tab, setTab] = useState(
        params[PENDING_TAB_PARAM] === PENDING_TABS.UNRESOLVED
            ? PENDING_TABS.UNRESOLVED
            : PENDING_TABS.ORPHANS
    )

    const summary = useMemo(() => summarizeConnections(model), [model])
    const listedTab = useDelayedValue(tab, ICON_TOGGLE.expandDuration)
    const rows = useMemo(() => buildPendingRows(listedTab, summary), [listedTab, summary])

    const isOrphans = tab === PENDING_TABS.ORPHANS
    const total = isOrphans ? summary.orphans.length : summary.unresolved.length
    const affected = isOrphans ? summary.orphans.length : summary.brokenNotes

    const tabs = useMemo(() => [
        [PENDING_TABS.ORPHANS, Link, summary.orphans.length, 'orphans'],
        [PENDING_TABS.UNRESOLVED, LinkOff, summary.unresolved.length, 'unresolved']
    ].map(([value, icon, count, legend]) => {
        const active = value === tab

        return {
            icon,
            label: `${count} ${t(`connections.${legend}`)}`,
            selected: active,
            testID: TEST_IDS.PENDING_TAB_PREFIX + value,
            onPress: () => setTab(value)
        }
    }), [tab, summary, t])

    const onPressEntity = useCallback((entity) => {
        if (entity.type === NOTE) pushOnce(getEditorPath(entity.id))
        else setMissing({ title: entityTitle(entity, model), path: '' })
    }, [setMissing, model])

    const renderItem = useCallback(({ item }) => (
        <EntityRow
            entity={item}
            title={entityTitle(item, model)}
            onPress={onPressEntity}
        />
    ), [model, onPressEntity])

    const header = (
        <View style={styles.header}>
            <HeroCard
                progress={summary.total ? affected / summary.total : 0}
                value={total}
                title={t(`connections.pending.${tab}.title`)}
            >
                <Typography variant='bodySmall' opacity={OPACITY.secondary}>
                    {t(`connections.pending.${tab}.description`)}
                </Typography>
            </HeroCard>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.tabs}
            >
                <ButtonGroup expandSelected buttons={tabs} />
            </ScrollView>
        </View>
    )

    if (loading) return <LoadingOverlay background={false} />

    return (
        <View style={styles.screen}>
            <GroupedList
                component={FlatList}
                data={rows}
                paged
                renderItem={renderItem}
                keyExtractor={entityKey}
                ListHeaderComponent={header}
                ItemSeparatorComponent={GroupSeparator}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[styles.list, { paddingBottom: SPACING.lg + bottom }]}
                ListEmptyComponent={(
                    <Typography
                        opacity={OPACITY.secondary}
                        styleProps={styles.empty}
                    >
                        {t(isOrphans ? 'message.orphans.empty' : 'message.unresolved.empty')}
                    </Typography>
                )}
            />

            <CreateNoteDialog missingNote={missingNote} />
        </View>
    )
}

export const PendingConnectionsScreen = () => {
    const ready = useDeferredReady()

    if (ready) return <ConnectionsPendingContent />

    return <LoadingOverlay background={false} />
}

const styles = StyleSheet.create({
    screen: {
        flex: 1
    },
    list: {
        padding: SPACING.lg
    },
    header: {
        gap: SPACING.md,
        paddingBottom: SPACING.lg
    },
    tabs: {
        flexGrow: 1,
        justifyContent: 'center'
    },
    empty: {
        paddingVertical: SPACING.lg,
        paddingHorizontal: SPACING.sm
    }
})
