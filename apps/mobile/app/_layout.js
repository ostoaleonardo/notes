import * as SplashScreen from 'expo-splash-screen'
import { Slot } from 'expo-router'
import { useEffect, useEffectEvent, useState } from 'react'
import { useLocales } from 'expo-localization'

import { DirectAccessGate } from '@/shared/components/direct-access-gate'
import { ErrorBoundary } from '@/shared/components/error-boundary'

import { useLanguage } from '@/shared/hooks/use-language'
import { useRouteTracker } from '@/shared/hooks/use-route-tracker'
import { usePurchasedPro } from '@/shared/hooks/use-purchased-pro'
import { ProProvider } from '@/shared/context/pro-context'
import Providers from './providers'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { loadBundledContent } from '@/shared/utils/bundled-content'
import { logError } from '@notes/shared/utils/log-error'

SplashScreen.preventAutoHideAsync()

export { ErrorBoundary }

export default function MainLayout() {
    const { initLanguage, syncSystemLanguage } = useLanguage()
    const locales = useLocales()
    useRouteTracker()

    const [isReady, setIsReady] = useState(false)
    const isPro = usePurchasedPro()

    const init = useEffectEvent(() => {
        initLanguage()
            .then(() => loadBundledContent())
            .catch((error) => logError(LOG_MESSAGES.ERROR_LOADING_APP, error))
            .finally(() => setIsReady(true))
    })

    useEffect(() => {
        init()
    }, [])

    const syncLanguage = useEffectEvent(() => {
        syncSystemLanguage()
    })

    useEffect(() => {
        syncLanguage()
    }, [locales])

    if (!isReady) {
        return null
    }

    return (
        <ProProvider isPro={isPro}>
            <Providers>
                <DirectAccessGate>
                    <Slot />
                </DirectAccessGate>
            </Providers>
        </ProProvider>
    )
}
