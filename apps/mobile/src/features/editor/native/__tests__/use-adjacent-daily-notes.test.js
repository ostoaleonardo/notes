import { renderHook } from '@testing-library/react-native'

import { useAdjacentDailyNotes } from '@/features/editor/native/hooks/use-adjacent-daily-notes'
import { findAdjacentDailyNote } from '@/shared/utils/daily-note'

jest.mock('@/shared/hooks/use-daily-note-settings', () => ({
    useDailyNoteSettings: () => ({ settings: { format: 'YYYY-MM-DD' } })
}))

jest.mock('@/shared/hooks/use-language', () => ({
    useLanguage: () => ({ currentLanguage: 'en' })
}))

jest.mock('@/shared/utils/daily-note', () => ({
    findAdjacentDailyNote: jest.fn(() => ({ path: 'daily.md' }))
}))

const notes = []
const current = { title: '2026-01-02' }

const render = () => renderHook(
    (requested) => useAdjacentDailyNotes({ requested, notes, current }),
    { initialProps: false }
)

describe('adjacent daily notes of the open note', () => {
    beforeEach(() => jest.clearAllMocks())

    test('are not looked up until they are requested', async () => {
        const { result } = await render()

        expect(result.current.previousDaily).toBeNull()
        expect(findAdjacentDailyNote).not.toHaveBeenCalled()
    })

    test('stay available after the request ends', async () => {
        const { result, rerender } = await render()

        await rerender(true)
        await rerender(false)

        expect(result.current.nextDaily).toEqual({ path: 'daily.md' })
        expect(findAdjacentDailyNote).toHaveBeenCalledTimes(2)
    })
})
