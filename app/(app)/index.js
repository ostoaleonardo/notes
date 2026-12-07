import { useEffect } from 'react'
import { Redirect, router } from 'expo-router'

import { useCurrentNote } from '@/shared/hooks/use-current-note'
import { useNavigationState } from '@/shared/context/navigation-readiness-context'
import { useSetting } from '@/shared/hooks/use-setting'
import { useSettings } from '@/shared/hooks/use-settings'
import { getStartupTarget } from '@/shared/utils/startup-target'
import { pushOnce } from '@/shared/utils/navigation'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export default function App() {
    const { loaded } = useSettings()
    const { currentId } = useCurrentNote()
    const { phase, isReady: navigationReady } = useNavigationState()
    const [startupBehavior] = useSetting(SETTING_KEYS.STARTUP_BEHAVIOR)

    const isReady = navigationReady && loaded

    useEffect(() => {
        if (!isReady) return

        const targetPath = getStartupTarget(startupBehavior, currentId)
        if (!targetPath) return

        router.replace(ROUTES.HOME)
        pushOnce(targetPath)
    }, [
        isReady,
        currentId,
        startupBehavior
    ])

    if (phase !== NAVIGATION_PHASES.READY) return <Redirect href={ROUTES.REPOSITORY_GATE} />
    return <Redirect href={ROUTES.HOME} />
}
