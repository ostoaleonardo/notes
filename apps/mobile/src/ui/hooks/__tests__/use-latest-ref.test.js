import { renderHook } from '@testing-library/react-native'

import { useLatestRef } from '../use-latest-ref'

describe('latest ref', () => {
    test('keeps the same ref and points it at the latest value after each render', async () => {
        const { result, rerender } = await renderHook(({ value }) => useLatestRef(value), {
            initialProps: { value: 'first' }
        })
        const ref = result.current

        await rerender({ value: 'second' })

        expect(result.current).toBe(ref)
        expect(ref.current).toBe('second')
    })
})
