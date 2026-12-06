import { useEffect } from 'react'
import * as SplashScreen from 'expo-splash-screen'
import { useTranslation } from 'react-i18next'

import { FilledButton } from '@/ui/button/filled-button'
import { MessageScreen } from '@/ui/message-screen'

import { useDirectAccess } from '@/shared/hooks/use-direct-access'

export const DirectAccessGate = ({ children }) => {
    const { t } = useTranslation()
    const { granted, request } = useDirectAccess()

    useEffect(() => {
        if (!granted) SplashScreen.hideAsync()
    }, [granted])

    if (granted) return children

    return (
        <MessageScreen
            title={t('direct_access.title')}
            message={t('direct_access.message')}
        >
            <FilledButton onPress={request}>
                {t('direct_access.button')}
            </FilledButton>
        </MessageScreen>
    )
}
