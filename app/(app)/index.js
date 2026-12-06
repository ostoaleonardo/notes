import { useEffect } from 'react'
import { Redirect, router } from 'expo-router'

import { useCurrentNote } from '@/shared/hooks/use-current-note'
import { useNotesLoading } from '@/shared/hooks/use-notes-loading'
import { useFolders } from '@/shared/hooks/use-folders'
import { useSetting } from '@/shared/hooks/use-setting'
import { useSettings } from '@/shared/hooks/use-settings'
import { getStartupTarget } from '@/shared/utils/startup-target'
import { pushOnce } from '@/shared/utils/navigation'

import { ROUTES } from '@/shared/constants/routes'
import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export default function App() {
    const loading = useNotesLoading()
    const { currentId } = useCurrentNote()
    const { activeRepository } = useFolders()
    const { loaded } = useSettings()
    const [startupBehavior] = useSetting(SETTING_KEYS.STARTUP_BEHAVIOR)

    const isReady = !!activeRepository && !loading && loaded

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

    if (!isReady) return <Redirect href={ROUTES.REPOSITORY_GATE} />
    return <Redirect href={ROUTES.HOME} />
}
