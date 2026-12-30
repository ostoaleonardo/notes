import { deleteItemAsync, getItem, setItem } from 'expo-secure-store'

import { PRO_PURCHASE_KEY } from '@/shared/constants/iap'

export const readProPurchase = () => getItem(PRO_PURCHASE_KEY)

export const writeProPurchase = (transactionId) => setItem(PRO_PURCHASE_KEY, transactionId)

export const clearProPurchase = () => deleteItemAsync(PRO_PURCHASE_KEY)
