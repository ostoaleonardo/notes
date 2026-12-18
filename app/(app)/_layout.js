import { useEffect } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { Stack } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { LoadingOverlay } from '@/ui/layout'
import { useTheme } from '@/ui/hooks/use-theme'
import { AppBar } from '@/shared/components/app-bar/app-bar'
import { IndexingNotice } from '@/shared/components/indexing-notice'

import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { useSettings } from '@/shared/hooks/use-settings'
import { useIndexingStatus } from '@/shared/hooks/use-indexing-status'
import { useNavigationReadiness } from '@/shared/hooks/use-navigation-readiness'
import { useGateNavigation } from '@/shared/hooks/use-gate-navigation'
import { useStartupTarget } from '@/shared/hooks/use-startup-target'
import { NavigationReadinessProvider } from '@/shared/context/navigation-readiness-context'
import { useFolders } from '@/shared/hooks/use-folders'
import { useFolderReconciliation } from '@/shared/hooks/use-folder-reconciliation'
import { useImportMarkdown } from '@/shared/hooks/use-import-markdown'
import { getScreenContentStyle } from '@/shared/utils/screen-content-style'
import { getEditorPath } from '@/shared/utils/editor-path'
import { pushOnce } from '@/shared/utils/navigation'
import { bootMark } from '@/shared/utils/boot-mark'
import { BOOT_MARKS } from '@/shared/constants/boot-marks'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

const useDevMenu = __DEV__ ? require('@/shared/hooks/use-dev-menu').useDevMenu : () => { }

const isIndexing = (status) => status !== null

export default function AppLayout() {
    const { t } = useTranslation()
    const { colors } = useTheme()
    const { importing } = useImportMarkdown()
    const { loaded: settingsLoaded } = useSettings()

    const indexing = useIndexingStatus(isIndexing)
    const notesLoading = useNotesLoading()

    const {
        loading,
        activeRepository,
        pendingWelcomeNoteId,
        clearPendingWelcomeNote
    } = useFolders()

    useFolderReconciliation()
    useDevMenu()

    const readiness = useNavigationReadiness({
        loading,
        activeRepository,
        notesLoading
    })

    useGateNavigation(readiness.phase)
    useStartupTarget(readiness.isReady)

    const booting = readiness.phase === NAVIGATION_PHASES.BOOTING
    const showDrawer = readiness.phase === NAVIGATION_PHASES.READY

    useEffect(() => {
        if (settingsLoaded && (!booting || indexing)) {
            bootMark(BOOT_MARKS.SPLASH_HIDE)
            SplashScreen.hideAsync()
        }
    }, [settingsLoaded, booting, indexing])

    useEffect(() => {
        if (showDrawer && pendingWelcomeNoteId) {
            pushOnce(getEditorPath(pendingWelcomeNoteId))
            clearPendingWelcomeNote()
        }
    }, [
        showDrawer,
        pendingWelcomeNoteId,
        clearPendingWelcomeNote
    ])

    if (booting) {
        return indexing && (
            <>
                <LoadingOverlay />
                <IndexingNotice />
            </>
        )
    }

    return (
        <NavigationReadinessProvider readiness={readiness}>
            <Stack
                screenOptions={{
                    headerShown: false,
                    animation: 'ios_from_right',
                    contentStyle: getScreenContentStyle(colors)
                }}
            >
                <Stack.Protected guard={showDrawer}>
                    <Stack.Screen name='(drawer)' />
                    <Stack.Screen
                        name='repositories/index'
                        options={{
                            headerShown: true,
                            title: t('title.repositories'),
                            header: (props) => <AppBar title={props.options.title} />
                        }}
                    />
                    <Stack.Screen
                        name='settings/index'
                        options={{
                            headerShown: true,
                            title: t('title.settings'),
                            header: (props) => <AppBar title={props.options.title} />
                        }}
                    />
                    <Stack.Screen name='connections/index' />
                    <Stack.Screen
                        name='connections/pending'
                        options={{
                            headerShown: true,
                            title: t('connections.pending.title'),
                            header: (props) => <AppBar title={props.options.title} />
                        }}
                    />
                    <Stack.Screen
                        name='version-history'
                        options={{
                            headerShown: true,
                            title: t('title.version_history'),
                            header: (props) => (
                                <AppBar
                                    title={props.options.title}
                                    trailing={props.options.headerRight?.({})}
                                />
                            )
                        }}
                    />
                    <Stack.Screen
                        name='image-viewer'
                        options={{
                            presentation: 'transparentModal',
                            animation: 'fade'
                        }}
                    />
                </Stack.Protected>

                <Stack.Protected guard={!showDrawer}>
                    <Stack.Screen name='repository-gate' />
                </Stack.Protected>
            </Stack>

            {(showDrawer && notesLoading || importing) && <LoadingOverlay />}
            <IndexingNotice />
        </NavigationReadinessProvider>
    )
}
