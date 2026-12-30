import { useEffect } from 'react'
import { usePathname } from 'expo-router'

import { useRecentNotes } from './use-recent-notes'
import { useSetting } from './use-setting'
import { useSettings } from './use-settings'
import { getStartupTarget } from '@/shared/utils/startup-target'
import { pushOnce } from '@/shared/utils/navigation'
import { takeOnce } from '@/shared/utils/startup-session'

import { ROUTES, STARTUP_REDIRECT_ROUTES } from '@/shared/constants/routes'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STARTUP_STEPS } from '@/shared/constants/startup-steps'

export const useStartupTarget = (navigationReady) => {
    const pathname = usePathname()
    const { loaded: settingsLoaded } = useSettings()
    const { activeId, loaded: recentsLoaded, registerCurrent } = useRecentNotes()
    const [startupBehavior] = useSetting(SETTING_KEYS.STARTUP_BEHAVIOR)

    const redirecting = STARTUP_REDIRECT_ROUTES.includes(pathname)
    const isReady = navigationReady && settingsLoaded && recentsLoaded && !redirecting

    useEffect(() => {
        if (!isReady || !takeOnce(STARTUP_STEPS.TARGET)) return

        const targetPath = getStartupTarget(startupBehavior, activeId)

        if (!targetPath) {
            if (activeId) registerCurrent('')
            return
        }

        if (pathname === ROUTES.HOME) pushOnce(targetPath)
    }, [
        isReady,
        pathname,
        activeId,
        startupBehavior,
        registerCurrent
    ])
}
