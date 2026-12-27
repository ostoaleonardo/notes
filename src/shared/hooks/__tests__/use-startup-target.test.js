import { renderHook } from '@testing-library/react-native'
import { usePathname } from 'expo-router'

import { useStartupTarget } from '../use-startup-target'
import { useRecentNotes } from '../use-recent-notes'
import { useSetting } from '../use-setting'
import { pushOnce } from '@/shared/utils/navigation'
import { takeOnce } from '@/shared/utils/startup-session'

import { ROUTES } from '@/shared/constants/routes'
import { STARTUP_BEHAVIORS } from '@/shared/constants/startup-behavior'

jest.mock('expo-router', () => ({ usePathname: jest.fn() }))
jest.mock('../use-recent-notes', () => ({ useRecentNotes: jest.fn() }))
jest.mock('../use-setting', () => ({ useSetting: jest.fn() }))
jest.mock('../use-settings', () => ({ useSettings: () => ({ loaded: true }) }))
jest.mock('@/shared/utils/navigation', () => ({ pushOnce: jest.fn() }))
jest.mock('@/shared/utils/startup-session', () => ({ takeOnce: jest.fn() }))

const registerCurrent = jest.fn()

const startAt = async (pathname) => {
    usePathname.mockReturnValue(pathname)

    const view = await renderHook(() => useStartupTarget(true))

    const moveTo = async (next) => {
        usePathname.mockReturnValue(next)
        await view.rerender()
    }

    return { moveTo }
}

describe('startup target', () => {
    beforeEach(() => {
        jest.clearAllMocks()

        const taken = new Set()
        takeOnce.mockImplementation((step) => !taken.has(step) && !!taken.add(step))

        useRecentNotes.mockReturnValue({
            activeId: 'a.md',
            loaded: true,
            registerCurrent
        })
        useSetting.mockReturnValue([STARTUP_BEHAVIORS.LAST_OPENED])
    })

    test.each([ROUTES.ROOT, ROUTES.REPOSITORY_GATE])(
        'waits for the redirect from %s before opening the last note',
        async (pathname) => {
            const { moveTo } = await startAt(pathname)

            expect(pushOnce).not.toHaveBeenCalled()

            await moveTo(ROUTES.HOME)

            expect(pushOnce).toHaveBeenCalledTimes(1)
            expect(pushOnce).toHaveBeenCalledWith('/notes/a.md')
        }
    )

    test('keeps the screen opened by a link instead of the last note', async () => {
        const { moveTo } = await startAt(ROUTES.DAILY_NOTE)

        await moveTo(ROUTES.HOME)

        expect(pushOnce).not.toHaveBeenCalled()
    })

    test('clears the active note when the app starts on home', async () => {
        useSetting.mockReturnValue([STARTUP_BEHAVIORS.HOME])

        await startAt(ROUTES.HOME)

        expect(registerCurrent).toHaveBeenCalledWith('')
        expect(pushOnce).not.toHaveBeenCalled()
    })
})
