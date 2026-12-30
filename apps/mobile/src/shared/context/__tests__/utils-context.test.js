import { useContext } from 'react'
import { act, renderHook } from '@testing-library/react-native'

import { UtilsContext, UtilsProvider } from '../utils-context'

const setup = () => renderHook(() => useContext(UtilsContext), { wrapper: UtilsProvider })

describe('utils context', () => {
    test('starts without a drawer folder', async () => {
        const { result } = await setup()

        expect(result.current.drawerFolderPath).toBeNull()
    })

    test('exposes a setter that updates the drawer folder', async () => {
        const { result } = await setup()

        await act(async () => result.current.setDrawerFolderPath('f'))

        expect(result.current.drawerFolderPath).toBe('f')
    })
})
