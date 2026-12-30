import { renderHook } from '@testing-library/react-native'

import { useStableList } from '../use-stable-list'

describe('stable list', () => {
    test('keeps the previous list when the items are the same', async () => {
        const { result, rerender } = await renderHook(
            ({ list }) => useStableList(list),
            { initialProps: { list: ['a', 'b'] } }
        )
        const first = result.current

        await rerender({ list: ['a', 'b'] })

        expect(result.current).toBe(first)
    })

    test('returns the new list when an item changes', async () => {
        const { result, rerender } = await renderHook(
            ({ list }) => useStableList(list),
            { initialProps: { list: ['a', 'b'] } }
        )
        const next = ['a', 'c']

        await rerender({ list: next })

        expect(result.current).toBe(next)
    })

    test('returns the new list when an item is added', async () => {
        const { result, rerender } = await renderHook(
            ({ list }) => useStableList(list),
            { initialProps: { list: ['a'] } }
        )
        const next = ['a', 'b']

        await rerender({ list: next })

        expect(result.current).toBe(next)
    })
})
