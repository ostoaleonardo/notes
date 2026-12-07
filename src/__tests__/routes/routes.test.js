import { Text } from 'react-native'
import { act, renderRouter, waitFor } from 'expo-router/testing-library'

import App from '../../../app/(app)/index'
import DailyNote from '../../../app/(app)/(drawer)/(workspace)/notes/daily'
import NotFound from '../../../app/+not-found'

import { NOT_FOUND_REDIRECT_DELAY } from '@/shared/constants/default-values'

const mockState = {
    phase: 'ready',
    dailyPath: null
}

const mockOpenDailyNote = jest.fn(() => Promise.resolve(mockState.dailyPath))

jest.mock('@/shared/context/navigation-readiness-context', () => ({
    useNavigationState: () => ({
        phase: mockState.phase,
        isReady: mockState.phase === 'ready'
    })
}))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeRepository: { id: 'repo' } })
}))

jest.mock('@/shared/hooks/use-current-note', () => ({
    useCurrentNote: () => ({ currentId: null })
}))

jest.mock('@/shared/hooks/use-settings', () => ({
    useSettings: () => ({ loaded: true })
}))

jest.mock('@/shared/hooks/use-setting', () => ({
    useSetting: () => ['last']
}))

jest.mock('@/shared/hooks/use-daily-note', () => ({
    useDailyNote: () => mockOpenDailyNote
}))

const screens = {
    'repository-gate': () => <Text>gate</Text>,
    'home/index': () => <Text>home</Text>,
    'notes/[slug]': () => <Text>note</Text>
}

afterEach(() => jest.useRealTimers())

beforeEach(() => {
    mockState.phase = 'ready'
    mockState.dailyPath = null
})

describe('startup route', () => {
    test('shows the folder gate while the drawer is not reachable', async () => {
        mockState.phase = 'gate'

        const app = await renderRouter({ index: App, ...screens })

        await waitFor(() => expect(app).toHavePathname('/repository-gate'))
    })
})

describe('daily note route', () => {
    test('replaces itself with the editor of the daily note', async () => {
        mockState.dailyPath = '2026-10-04.md'

        const app = await renderRouter(
            { index: () => null, 'notes/daily': DailyNote, ...screens },
            { initialUrl: '/notes/daily' }
        )

        await waitFor(() => expect(app).toHavePathname('/notes/2026-10-04.md'))
    })
})

describe('daily note route when opening fails', () => {
    test('sends the user home instead of staying blank', async () => {
        mockOpenDailyNote.mockRejectedValueOnce(new Error('disk error'))

        const app = await renderRouter(
            { index: () => null, 'notes/daily': DailyNote, ...screens },
            { initialUrl: '/notes/daily' }
        )

        await waitFor(() => expect(app).toHavePathname('/home'))
    })
})

describe('not found route', () => {
    test('sends the user home after the redirect delay', async () => {
        const app = await renderRouter(
            { '+not-found': NotFound, ...screens },
            { initialUrl: '/missing' }
        )

        expect(app).toHavePathname('/missing')

        await act(async () => {
            jest.advanceTimersByTime(NOT_FOUND_REDIRECT_DELAY)
        })

        expect(app).toHavePathname('/home')
    })
})
