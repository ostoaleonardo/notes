import { deleteItemAsync, getItem, setItem } from 'expo-secure-store'

import { clearProPurchase, readProPurchase, writeProPurchase } from '../pro-purchase'
import { PRO_PURCHASE_KEY } from '@/shared/constants/iap'

jest.mock('expo-secure-store', () => ({
    getItem: jest.fn(),
    setItem: jest.fn(),
    deleteItemAsync: jest.fn(async () => {})
}))

describe('pro purchase cache', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('reads the stored transaction', () => {
        getItem.mockReturnValue('tx-1')

        expect(readProPurchase()).toBe('tx-1')
        expect(getItem).toHaveBeenCalledWith(PRO_PURCHASE_KEY)
    })

    test('stores the transaction under its own key', () => {
        writeProPurchase('tx-1')

        expect(setItem).toHaveBeenCalledWith(PRO_PURCHASE_KEY, 'tx-1')
    })

    test('removes the stored transaction', async () => {
        await clearProPurchase()

        expect(deleteItemAsync).toHaveBeenCalledWith(PRO_PURCHASE_KEY)
    })
})
