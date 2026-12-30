import { finishTransaction } from 'expo-iap'

import { acknowledgePurchase } from '../acknowledge-purchase'

jest.mock('expo-iap', () => ({
    finishTransaction: jest.fn()
}))

const purchase = { id: 'order', purchaseToken: 'token' }

describe('acknowledge purchase', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('shares one acknowledgement while it is in flight', async () => {
        let resolve
        finishTransaction.mockReturnValue(new Promise((done) => { resolve = done }))

        const first = acknowledgePurchase(purchase)
        const second = acknowledgePurchase({ ...purchase })
        resolve()
        await Promise.all([first, second])

        expect(finishTransaction).toHaveBeenCalledTimes(1)
        expect(finishTransaction).toHaveBeenCalledWith({ purchase, isConsumable: false })
    })

    test('acknowledges again after the previous attempt failed', async () => {
        finishTransaction.mockRejectedValueOnce(new Error('unavailable'))
        finishTransaction.mockResolvedValueOnce()

        await expect(acknowledgePurchase(purchase)).rejects.toThrow('unavailable')
        await acknowledgePurchase(purchase)

        expect(finishTransaction).toHaveBeenCalledTimes(2)
    })
})
