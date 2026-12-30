import { renderHook } from '@testing-library/react-native'

import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

import {
    NavigationReadinessProvider,
    useNavigationState
} from '../navigation-readiness-context'

describe('navigation readiness context', () => {
    test('assumes the app is ready outside a provider', async () => {
        const { result } = await renderHook(() => useNavigationState())

        expect(result.current.phase).toBe(NAVIGATION_PHASES.READY)
    })

    test('exposes the readiness given to the provider', async () => {
        const wrapper = ({ children }) => (
            <NavigationReadinessProvider readiness={{ phase: NAVIGATION_PHASES.GATE, isReady: false }}>
                {children}
            </NavigationReadinessProvider>
        )

        const { result } = await renderHook(() => useNavigationState(), { wrapper })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.GATE, isReady: false })
    })
})
