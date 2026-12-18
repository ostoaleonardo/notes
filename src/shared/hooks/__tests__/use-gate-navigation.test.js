import { renderHook } from '@testing-library/react-native'
import { router } from 'expo-router'

import { useGateNavigation } from '../use-gate-navigation'

import { ROUTES } from '@/shared/constants/routes'
import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }))

const changePhase = async (from, to) => {
    const { rerender } = await renderHook(useGateNavigation, { initialProps: from })

    await rerender(to)
}

describe('navigate when the repository gate appears or disappears', () => {
    beforeEach(() => {
        router.replace.mockClear()
    })

    test('goes home when the app becomes ready after the gate', async () => {
        await changePhase(NAVIGATION_PHASES.GATE, NAVIGATION_PHASES.READY)

        expect(router.replace).toHaveBeenCalledWith(ROUTES.HOME)
    })

    test('goes to the gate when the active repository disappears', async () => {
        await changePhase(NAVIGATION_PHASES.READY, NAVIGATION_PHASES.GATE)

        expect(router.replace).toHaveBeenCalledWith(ROUTES.REPOSITORY_GATE)
    })

    test('does not navigate when the app starts ready', async () => {
        await renderHook(useGateNavigation, { initialProps: NAVIGATION_PHASES.READY })

        expect(router.replace).not.toHaveBeenCalled()
    })

    test('does not navigate from booting to the gate', async () => {
        await changePhase(NAVIGATION_PHASES.BOOTING, NAVIGATION_PHASES.GATE)

        expect(router.replace).not.toHaveBeenCalled()
    })
})
