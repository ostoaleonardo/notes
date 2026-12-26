import { renderHook } from '@testing-library/react-native'

import { useDeliveredText } from '../use-delivered-text'

const render = async (props) => renderHook((current) => useDeliveredText(current), { initialProps: props })

describe('delivering the note text to the editor', () => {
    test('sends nothing while the editor does not need the text', async () => {
        const { result } = await render({ text: 'body', needed: false, scope: 'a' })

        expect(result.current).toBe('')
    })

    test('sends the text as soon as the editor needs it', async () => {
        const { result, rerender } = await render({ text: 'body', needed: false, scope: 'a' })

        await rerender({ text: 'body', needed: true, scope: 'a' })

        expect(result.current).toBe('body')
    })

    test('keeps sending the text after the editor stops needing it', async () => {
        const { result, rerender } = await render({ text: 'body', needed: true, scope: 'a' })

        await rerender({ text: 'body', needed: false, scope: 'a' })

        expect(result.current).toBe('body')
    })

    test('stops sending the text when another note is opened that does not need it', async () => {
        const { result, rerender } = await render({ text: 'body', needed: true, scope: 'a' })

        await rerender({ text: 'other', needed: false, scope: 'b' })

        expect(result.current).toBe('')
    })
})
