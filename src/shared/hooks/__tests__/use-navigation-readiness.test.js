import { renderHook } from '@testing-library/react-native'

import { NAVIGATION_PHASES } from '@/shared/constants/navigation-phase'

import { useNavigationReadiness } from '../use-navigation-readiness'

const settled = { loading: false, activeRepository: { id: 'r1' }, notesLoading: false }

const renderReadiness = (initialProps) => renderHook(
    (props) => useNavigationReadiness(props),
    { initialProps }
)

describe('navigation readiness', () => {
    test('is booting while folders are still loading', async () => {
        const { result } = await renderReadiness({
            loading: true,
            activeRepository: null,
            notesLoading: true
        })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.BOOTING, isReady: false })
    })

    test('is booting while notes load for the first time', async () => {
        const { result } = await renderReadiness({ ...settled, notesLoading: true })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.BOOTING, isReady: false })
    })

    test('shows the gate once settled with no active repository', async () => {
        const { result } = await renderReadiness({ ...settled, activeRepository: null })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.GATE, isReady: false })
    })

    test('is ready once settled with notes loaded', async () => {
        const { result } = await renderReadiness(settled)

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.READY, isReady: true })
    })

    test('stays ready while notes reload after being ready', async () => {
        const { result, rerender } = await renderReadiness(settled)

        await rerender({ ...settled, notesLoading: true })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.READY, isReady: false })
    })

    test('goes back to booting when folders reload after being ready', async () => {
        const { result, rerender } = await renderReadiness(settled)

        await rerender({ ...settled, loading: true })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.BOOTING, isReady: false })
    })

    test('stays on the gate while the picked repository loads its notes', async () => {
        const { result, rerender } = await renderReadiness({ ...settled, activeRepository: null })

        await rerender({ ...settled, notesLoading: true })

        expect(result.current.phase).toBe(NAVIGATION_PHASES.GATE)
    })

    test('moves from the gate to ready once the picked repository loads', async () => {
        const { result, rerender } = await renderReadiness({ ...settled, activeRepository: null })

        await rerender(settled)

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.READY, isReady: true })
    })

    test('shows the gate when the active repository is cleared after being ready', async () => {
        const { result, rerender } = await renderReadiness(settled)

        await rerender({ ...settled, activeRepository: null })

        expect(result.current).toEqual({ phase: NAVIGATION_PHASES.GATE, isReady: false })
    })

    test('stays on the gate while a replacement repository loads after being cleared', async () => {
        const { result, rerender } = await renderReadiness(settled)

        await rerender({ ...settled, activeRepository: null })
        await rerender({ ...settled, activeRepository: { id: 'r2' }, notesLoading: true })

        expect(result.current.phase).toBe(NAVIGATION_PHASES.GATE)
    })
})
