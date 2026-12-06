import { renderHook } from '@testing-library/react-native'
import { router } from 'expo-router'

import { useRedirectWhenMissing } from '../use-redirect-when-missing'
import { ROUTES } from '@/shared/constants/routes'

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }))

let mockActiveId = ''

jest.mock('../use-recent-notes', () => ({
    useRecentNotes: () => ({ activeId: mockActiveId })
}))

const render = ({ notes, path }) => renderHook(() => useRedirectWhenMissing({
    notes,
    loading: false,
    pathRef: { current: path },
    runExclusive: (task) => task()
}))

describe('redirect when the open note is missing', () => {
    beforeEach(() => {
        router.replace.mockClear()
        mockActiveId = ''
    })

    test('stays when the note still exists', async () => {
        await render({ notes: [{ path: 'a.md' }], path: 'a.md' })

        expect(router.replace).not.toHaveBeenCalled()
    })

    test('goes home when the note disappeared', async () => {
        await render({ notes: [{ path: 'b.md' }], path: 'a.md' })

        expect(router.replace).toHaveBeenCalledWith(ROUTES.HOME)
    })

    test('follows the note to the path its folder was renamed to', async () => {
        mockActiveId = 'New/a.md'

        await render({ notes: [{ path: 'New/a.md' }], path: 'Old/a.md' })

        expect(router.replace).toHaveBeenCalledWith(`${ROUTES.EDIT_NOTE}${encodeURIComponent('New/a.md')}`)
    })

    test('goes home when the renamed path is not loaded yet', async () => {
        mockActiveId = 'New/a.md'

        await render({ notes: [{ path: 'other.md' }], path: 'Old/a.md' })

        expect(router.replace).toHaveBeenCalledWith(ROUTES.HOME)
    })
})
