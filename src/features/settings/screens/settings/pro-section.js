import { useEffect, useEffectEvent, useState } from 'react'
import { ErrorCode, finishTransaction, useIAP } from 'expo-iap'
import { useTranslation } from 'react-i18next'

import { Progress } from '@/ui/progress'
import { ListItem } from '@/ui/list-item'
import { Section } from '@/ui/section'
import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { usePro } from '@/shared/hooks/use-pro'
import { findProPurchase } from '@/shared/utils/iap'
import { writeProPurchase } from '@/shared/utils/pro-purchase'

import { ArrowForward } from '@/icons/arrow-forward'
import { Check } from '@/ui/icons/check'

import { PRODUCT_ID } from '@/shared/constants/iap'
import { SPACING } from '@/shared/constants/theme'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { logError } from '@/shared/utils/log-error'
import { attempt } from '@/shared/utils/attempt'

export const ProSection = () => {
    const { t } = useTranslation()
    const { pro, setPro } = usePro()
    const [loading, setLoading] = useState(false)

    const {
        connected,
        fetchProducts,
        requestPurchase,
        availablePurchases,
        getAvailablePurchases
    } = useIAP({
        onPurchaseSuccess: (purchase) => {
            onSuccessfulPurchase(purchase)
        },
        onPurchaseError: (error) => {
            logError(LOG_MESSAGES.ERROR_PURCHASING_PRO, error)
            onErrorPurchase(error)
        }
    })

    const loadPurchases = useEffectEvent(async () => {
        fetchProducts({
            skus: PRODUCT_ID,
            type: 'in-app'
        })

        await getAvailablePurchases()
    })

    useEffect(() => {
        if (connected) loadPurchases()
    }, [connected])

    const purcharsePro = async () => {
        await requestPurchase({
            request: {
                google: { skus: PRODUCT_ID }
            }
        })
    }

    const onSuccessfulPurchase = async (purchase) => {
        writeProPurchase(purchase.transactionId)

        await finishTransaction({
            purchase,
            isConsumable: false
        })

        setPro(true)
        showSnackbar(t('pro.messages.success'))
    }

    const onErrorPurchase = (error) => {
        switch (error.code) {
            case ErrorCode.UserCancelled:
                break
            case ErrorCode.ItemUnavailable:
                showSnackbar(t('pro.messages.available'))
                break
            case ErrorCode.ServiceError:
                showSnackbar(t('pro.messages.services'))
                break
            case ErrorCode.DeveloperError:
                showSnackbar(t('pro.messages.support'))
                break
            default:
                showSnackbar(error.message)
        }
    }

    const restorePurchases = async () => {
        await attempt(async () => {
            setLoading(true)

            const proPurchase = findProPurchase(availablePurchases)

            if (proPurchase) {
                setPro(true)
                writeProPurchase(proPurchase.transactionId)
                showSnackbar(t('pro.messages.success'))
            } else {
                showSnackbar(t('pro.messages.no_purchased'))
            }
        }, { log: LOG_MESSAGES.ERROR_RESTORING_PURCHASES })

        setLoading(false)
    }

    if (!connected) return null

    return (
        <Section
            title={t('settings.pro')}
            containerStyle={{ paddingHorizontal: SPACING.lg }}
            contentStyle={{ gap: SPACING.xxxs }}
        >
            <ListItem
                title={t(pro ? 'pro.pro' : 'pro.get')}
                description={t(pro ? 'pro.success' : 'pro.features')}
                trailingIcon={pro ? Check : ArrowForward}
                onPress={pro ? null : purcharsePro}
            />
            {!pro && (
                <ListItem
                    title={t('pro.restore')}
                    description={t('pro.purchased')}
                    trailingIcon={loading ? undefined : ArrowForward}
                    trailingContent={loading ? <Progress /> : undefined}
                    onPress={restorePurchases}
                />
            )}
        </Section>
    )
}
