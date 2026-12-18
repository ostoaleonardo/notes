import { useEffect } from 'react'
import { router } from 'expo-router'

import { useRecentNotes } from './use-recent-notes'
import { useSetting } from './use-setting'
import { useSettings } from './use-settings'
import { getStartupTarget } from '@/shared/utils/startup-target'
import { pushOnce } from '@/shared/utils/navigation'
import { takeOnce } from '@/shared/utils/startup-session'

import { ROUTES } from '@/shared/constants/routes'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STARTUP_STEPS } from '@/shared/constants/startup-steps'

export const useStartupTarget = (navigationReady) => {
    const { loaded: settingsLoaded } = useSettings()
    const { activeId, loaded: recentsLoaded, registerCurrent } = useRecentNotes()
    const [startupBehavior] = useSetting(SETTING_KEYS.STARTUP_BEHAVIOR)

    const isReady = navigationReady && settingsLoaded && recentsLoaded

    useEffect(() => {
        if (!isReady || !takeOnce(STARTUP_STEPS.TARGET)) return

        const targetPath = getStartupTarget(startupBehavior, activeId)

        if (!targetPath) {
            if (activeId) registerCurrent('')
            return
        }

        router.replace(ROUTES.HOME)
        pushOnce(targetPath)
    }, [
        isReady,
        activeId,
        startupBehavior,
        registerCurrent
    ])
}
