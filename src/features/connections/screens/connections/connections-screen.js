import { useCallback, useEffect, useMemo } from 'react'
import { BackHandler, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { AppBar } from '@/shared/components/app-bar/app-bar'
import { LoadingOverlay } from '@/ui/layout'
import { ConnectionSheets } from '@/features/connections/screens/connections/connection-sheets'
import { ConnectionsAppBar } from '@/features/connections/screens/connections/connections-app-bar'
import { FocusCrumbs } from '@/features/connections/screens/connections/focus-crumbs'
import { FocusPager } from '@/features/connections/screens/connections/focus-pager'
import { FocusStage } from '@/features/connections/screens/connections/focus-stage'

import { useConnectionsSession } from '@/shared/hooks/use-connections-session'
import { useDeferredReady } from '@/shared/hooks/use-deferred-ready'
import { useFocusNavigation } from '@/shared/hooks/use-focus-navigation'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'

import { CONNECTION_TYPES } from '@/shared/constants/connections'
import { BOTTOM_GAP, SPACING } from '@/shared/constants/theme'

const { NOTE, FILE, MISSING } = CONNECTION_TYPES

const ConnectionsContent = () => {
    const { t } = useTranslation()
    const loading = useNotesLoading()
    const insets = useSafeAreaInsets()
    const session = useConnectionsSession()

    const {
        model,
        getTitle,
        summary,
        relationsSheet,
        originSheet,
        onOpenEntity,
        onCreate,
        onOpenPending
    } = session

    const nav = useFocusNavigation(model)
    const { trail, focus, satellites, page, pages, enter, up, jump, setOrigin, turnPage } = nav

    useEffect(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            if (trail.length < 2) return false

            up()
            return true
        })

        return () => subscription.remove()
    }, [trail.length, up])

    const onPressNode = useCallback((entity, isCenter) => {
        if (isCenter) {
            relationsSheet.onOpen()
            return
        }

        if (entity.type === FILE) onOpenEntity(entity)
        else enter(entity)
    }, [relationsSheet, onOpenEntity, enter])

    const onEnterFromSheet = useCallback((entity) => {
        relationsSheet.onClose()
        enter(entity)
    }, [relationsSheet, enter])

    const onSelectOrigin = useCallback((entity) => {
        originSheet.onClose()
        setOrigin(entity)
    }, [originSheet, setOrigin])

    const sheetPrimary = useMemo(() => {
        if (focus.type === NOTE || focus.type === FILE) {
            return { label: t('connections.open'), onPress: onOpenEntity }
        }

        if (focus.type === MISSING) return { label: t('notes.create'), onPress: onCreate }

        return null
    }, [focus.type, t, onOpenEntity, onCreate])

    return (
        <View style={styles.screen}>
            <ConnectionsAppBar
                pendingCount={summary.orphans.length + summary.unresolved.length}
                onPending={onOpenPending}
                onSearch={originSheet.onOpen}
            />

            <View style={styles.crumbs}>
                <FocusCrumbs trail={trail} getTitle={getTitle} onJump={jump} />
            </View>

            <View style={styles.body}>
                <FocusStage
                    focus={focus}
                    focusTitle={getTitle(focus)}
                    satellites={satellites}
                    hasPager={pages > 1}
                    getTitle={getTitle}
                    emptyLabel={t('connections.no_relations')}
                    loading={loading}
                    onPressNode={onPressNode}
                    onSwipe={turnPage}
                />

                {pages > 1 && (
                    <View
                        pointerEvents='box-none'
                        style={[styles.pager, { paddingBottom: insets.bottom + BOTTOM_GAP }]}
                    >
                        <FocusPager
                            page={page}
                            pages={pages}
                            onTurn={turnPage}
                        />
                    </View>
                )}
            </View>

            <ConnectionSheets
                session={session}
                entity={focus}
                primary={sheetPrimary}
                onViewTree={onEnterFromSheet}
                onSelectOrigin={onSelectOrigin}
            />
        </View>
    )
}

export const ConnectionsScreen = () => {
    const { t } = useTranslation()
    const ready = useDeferredReady()

    if (ready) return <ConnectionsContent />

    return (
        <View style={styles.screen}>
            <AppBar title={t('connections.title')} />
            <LoadingOverlay background={false} />
        </View>
    )
}

const styles = StyleSheet.create({
    screen: {
        flex: 1
    },
    crumbs: {
        paddingBottom: SPACING.sm
    },
    body: {
        flex: 1
    },
    pager: {
        left: 0,
        right: 0,
        bottom: 0,
        position: 'absolute'
    }
})
