import {
    clearVersionHistorySession,
    getVersionHistorySession,
    openVersionHistory
} from '../version-history-session'
import { pushOnce } from '@/shared/utils/navigation'

import { ROUTES } from '@/shared/constants/routes'

jest.mock('@/shared/utils/navigation', () => ({
    pushOnce: jest.fn()
}))

describe('version history session', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        clearVersionHistorySession()
    })

    test('stores the session and navigates to the history screen', () => {
        const session = { filename: 'note-1' }

        openVersionHistory(session)

        expect(getVersionHistorySession()).toBe(session)
        expect(pushOnce).toHaveBeenCalledWith(ROUTES.VERSION_HISTORY)
    })

    test('forgets the session once it is cleared', () => {
        openVersionHistory({ filename: 'note-1' })

        clearVersionHistorySession()

        expect(getVersionHistorySession()).toBeNull()
    })
})
