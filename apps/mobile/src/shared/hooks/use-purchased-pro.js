import { useCallback, useEffect, useRef, useState } from 'react'
import { isDevice } from 'expo-device'
import { getAvailablePurchases, initConnection } from 'expo-iap'

import { useOnForeground } from './use-on-foreground'
import { findProPurchase } from '@/shared/utils/iap'
import { acknowledgePurchase } from '@/shared/utils/acknowledge-purchase'
import { clearProPurchase, readProPurchase, writeProPurchase } from '@/shared/utils/pro-purchase'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { logError } from '@notes/shared/utils/log-error'

export function usePurchasedPro() {
    const [isPro, setIsPro] = useState(false)
    const connectedRef = useRef(false)

    const checkPurchases = useCallback(async () => {
        if (!isDevice) return

        try {
            if (!connectedRef.current) {
                await initConnection()
                connectedRef.current = true
            }

            const purchases = await getAvailablePurchases()
            const proPurchase = findProPurchase(purchases)

            if (proPurchase) {
                setIsPro(true)
                writeProPurchase(proPurchase.transactionId)

                if (!proPurchase.isAcknowledgedAndroid) {
                    await acknowledgePurchase(proPurchase)
                }
            } else {
                setIsPro(false)
                await clearProPurchase()
            }
        } catch (error) {
            connectedRef.current = false
            logError(LOG_MESSAGES.ERROR_CHECKING_PRO_PURCHASE, error)
        }
    }, [])

    useEffect(() => {
        const hydrate = async () => {
            try {
                if (readProPurchase()) setIsPro(true)
            } catch (error) {
                logError(LOG_MESSAGES.ERROR_READING_STORED_PRO_PURCHASE, error)
            }

            await checkPurchases()
        }

        hydrate()
    }, [checkPurchases])

    useOnForeground(checkPurchases)

    return isPro
}
