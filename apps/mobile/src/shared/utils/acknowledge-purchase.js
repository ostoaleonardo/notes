import { finishTransaction } from 'expo-iap'

const pending = new Map()

export const acknowledgePurchase = (purchase) => {
    const key = purchase.purchaseToken ?? purchase.id

    if (!pending.has(key)) {
        const task = finishTransaction({ purchase, isConsumable: false })
            .finally(() => pending.delete(key))

        pending.set(key, task)
    }

    return pending.get(key)
}
