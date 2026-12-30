import { router, useCanGoBack, useNavigation } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { useNavigationState } from '@/shared/context/navigation-readiness-context'
import { AppBarHeader } from '@/ui/app-bar-header'
import { IconButton } from '@/ui/button/icon-button'

import { ICON_BUTTON } from '@/ui/tokens/components'

import { ArrowBack } from '@/icons/arrow-back'
import { Menu } from '@/icons/menu'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'
import { TEST_IDS } from '@notes/shared/constants/test-ids'
import { DRAWER_ACTIONS } from '@/shared/constants/drawer-views'
import { APP_BAR_MODES } from '@/shared/constants/app-bar'

export const AppBar = ({
    title,
    trailing,
    mode = APP_BAR_MODES.BACK
}) => {
    const { t } = useTranslation()
    const { phase } = useNavigationState()

    const canGoBack = useCanGoBack()
    const navigation = useNavigation()
    const goBack = () => (canGoBack ? router.back() : router.replace(ROUTES.HOME))
    const openDrawer = () => navigation.dispatch({ type: DRAWER_ACTIONS.OPEN })

    const isReady = phase === NAVIGATION_PHASES.READY

    const backButton = (canGoBack || isReady) && (
        <IconButton
            appearance={ICON_BUTTON.appBar}
            icon={ArrowBack}
            label={t('button.back')}
            testID={TEST_IDS.APP_BAR_BACK}
            onPress={goBack}
        />
    )

    const menuButton = isReady && (
        <IconButton
            appearance={ICON_BUTTON.appBar}
            icon={Menu}
            label={t('drawer.open')}
            testID={TEST_IDS.APP_BAR_MENU}
            onPress={openDrawer}
        />
    )

    const leading = mode === APP_BAR_MODES.BACK ? backButton : menuButton

    return (
        <AppBarHeader
            title={title}
            leading={leading}
            trailing={trailing}
        />
    )
}
