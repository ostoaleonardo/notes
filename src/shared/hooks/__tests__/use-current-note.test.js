import { renderHook } from '@testing-library/react-native'

import { useCurrentNote } from '../use-current-note'
import { CurrentNoteContext } from '@/shared/context/current-note-context'

const mockRegisterCurrent = jest.fn()

jest.mock('../use-recent-notes', () => ({
    useRecentNotes: () => ({ registerCurrent: mockRegisterCurrent })
}))

jest.mock('expo-router', () => ({
    useFocusEffect: jest.fn()
}))

const wrapper = ({ children }) => (
    <CurrentNoteContext.Provider value={{ currentId: 'a' }}>
        {children}
    </CurrentNoteContext.Provider>
)

describe('current note hook', () => {
    test('exposes the current id from context', async () => {
        const { result } = await renderHook(() => useCurrentNote(), { wrapper })

        expect(result.current.currentId).toBe('a')
    })

    test('exposes the register function of the recent notes state', async () => {
        const { result } = await renderHook(() => useCurrentNote(), { wrapper })

        result.current.registerCurrent('n1')

        expect(mockRegisterCurrent).toHaveBeenCalledWith('n1')
    })
})
