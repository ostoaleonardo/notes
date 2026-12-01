import { ErrorCode } from 'expo-iap'

export const PRO = 'notes.pro'

export const PRODUCT_ID = [PRO]

export const PRO_PURCHASE_KEY = 'pro-purchase'

export const EXPECTED_PURCHASE_ERRORS = new Set([ErrorCode.UserCancelled, ErrorCode.PurchaseInProgress])

export const PURCHASE_STATES = {
    PURCHASED: 'purchased'
}
