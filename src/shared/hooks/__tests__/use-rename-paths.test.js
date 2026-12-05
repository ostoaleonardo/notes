import { renderHook } from '@testing-library/react-native'

import { PinnedContext } from '@/shared/context/pinned-context'

import { useRenamePaths } from '../use-rename-paths'

const mockRenamers = {
    pinned: jest.fn(),
    recents: jest.fn(),
    drawer: jest.fn(),
    repository: jest.fn(),
    dailyNote: jest.fn()
}

jest.mock('@/shared/context/pinned-context', () => {
    const { createContext } = require('react')

    return { PinnedContext: createContext() }
})
jest.mock('../use-recent-notes', () => ({
    useRecentNotes: () => ({ renamePaths: mockRenamers.recents })
}))
jest.mock('../use-drawer-state', () => ({
    useDrawerState: () => ({ renamePaths: mockRenamers.drawer })
}))
jest.mock('../use-settings', () => ({
    useSettings: () => ({ renamePaths: mockRenamers.repository })
}))
jest.mock('../use-daily-note-settings', () => ({
    useDailyNoteSettings: () => ({ renamePaths: mockRenamers.dailyNote })
}))

const expectAllCalledWith = (from, to) => {
    Object.values(mockRenamers).forEach((renamer) => {
        expect(renamer).toHaveBeenCalledWith(from, to)
    })
}

const setup = () => renderHook(() => useRenamePaths(), {
    wrapper: ({ children }) => (
        <PinnedContext.Provider value={{ renamePaths: mockRenamers.pinned }}>
            {children}
        </PinnedContext.Provider>
    )
})

describe('rename paths', () => {
    beforeEach(() => jest.clearAllMocks())

    test('rewrites every state file with the new path', async () => {
        const { result } = await setup()

        result.current.renamePaths('Work', 'Jobs')

        expectAllCalledWith('Work', 'Jobs')
    })

    test('ignores empty or unchanged paths', async () => {
        const { result } = await setup()

        result.current.renamePaths('Work', 'Work')
        result.current.renamePaths('', 'Jobs')

        Object.values(mockRenamers).forEach((renamer) => {
            expect(renamer).not.toHaveBeenCalled()
        })
    })

    test('rewrites a renamed note by its path', async () => {
        const { result } = await setup()

        result.current.renameNote('Work/A.md', 'Jobs/A.md')

        expectAllCalledWith('Work/A.md', 'Jobs/A.md')
    })

    test('maps template ids to their templates path', async () => {
        const { result } = await setup()

        result.current.renameNote('template:a.md', 'template:b.md')

        expectAllCalledWith('templates/a.md', 'templates/b.md')
    })
})
