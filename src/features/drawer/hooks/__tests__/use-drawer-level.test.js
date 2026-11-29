import { BackHandler } from 'react-native'
import { act, renderHook } from '@testing-library/react-native'

import { useDrawerLevel } from '../use-drawer-level'

import { DRAWER_ITEM_TYPES } from '@/shared/constants/drawer-views'

const ROOT = { id: 'root', uri: 'content://root', alias: 'Notes', parentId: null }
const WORK = { id: 'work', uri: 'content://root/work', alias: 'Work', parentId: 'root' }
const PLANS = { id: 'plans', uri: 'content://root/work/plans', alias: 'Plans', parentId: 'work' }

let mockNotes = []
let mockCurrentId = ''

jest.mock('react-native-reanimated', () => ({
    SlideInRight: { duration: () => 'forward' },
    SlideInLeft: { duration: () => 'back' }
}))
jest.mock('@/shared/hooks/use-notes', () => ({
    useNotes: () => ({ notes: mockNotes })
}))
jest.mock('@/shared/hooks/use-current-note', () => ({
    useCurrentNote: () => ({ currentId: mockCurrentId })
}))
jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => ({ activeFolderTree: [ROOT, WORK, PLANS] })
}))
jest.mock('@/shared/hooks/use-utils', () => {
    const { useState } = require('react')

    return {
        useUtils: () => {
            const [drawerFolderId, setDrawerFolderId] = useState(null)
            return { drawerFolderId, setDrawerFolderId }
        }
    }
})

const note = (title, folderId) => ({ path: `${folderId}::${title}.md`, title, folderId })

const setup = (props = {}) => renderHook(
    (hookProps) => useDrawerLevel(hookProps),
    { initialProps: { sort: null, drawerOpen: true, ...props } }
)

const rowTypes = (rows) => rows.map((row) => row.type)

describe('drawer level', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockNotes = [note('Idea', 'root'), note('Task', 'work')]
        mockCurrentId = ''
    })

    test('starts at the repository root with its folders and notes', async () => {
        const { result } = await setup()

        expect(result.current.folderId).toBe('root')
        expect(result.current.isRoot).toBe(true)
        expect(result.current.hasFolders).toBe(true)
        expect(rowTypes(result.current.rows)).toEqual([DRAWER_ITEM_TYPES.REPOSITORY, DRAWER_ITEM_TYPES.NOTE])
    })

    test('enters a folder and goes back up one level', async () => {
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('work'))

        expect(result.current.folderId).toBe('work')
        expect(result.current.isRoot).toBe(false)
        expect(rowTypes(result.current.rows)).toEqual([
            DRAWER_ITEM_TYPES.LEVEL,
            DRAWER_ITEM_TYPES.REPOSITORY,
            DRAWER_ITEM_TYPES.NOTE
        ])

        expect(result.current.entering).toBe('forward')

        await act(async () => result.current.onUpLevel())

        expect(result.current.folderId).toBe('root')
        expect(result.current.entering).toBe('back')
    })

    test('opens the folder of the current note', async () => {
        mockCurrentId = 'work::Task.md'

        const { result } = await setup()

        expect(result.current.folderId).toBe('work')
    })

    test('falls back to the root when the folder no longer exists', async () => {
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('deleted'))

        expect(result.current.folderId).toBe('root')
    })

    test('goes up a level on the hardware back button while open in a subfolder', async () => {
        const addListener = jest.spyOn(BackHandler, 'addEventListener')
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('plans'))
        const [, onBack] = addListener.mock.calls.at(-1)

        let handled
        await act(async () => { handled = onBack() })

        expect(handled).toBe(true)
        expect(result.current.folderId).toBe('work')
    })

    test('leaves the back button alone at the root or with the drawer closed', async () => {
        const addListener = jest.spyOn(BackHandler, 'addEventListener')
        const { result, rerender } = await setup()

        expect(addListener).not.toHaveBeenCalled()

        await act(async () => result.current.onEnterFolder('work'))
        addListener.mockClear()
        await rerender({ sort: null, drawerOpen: false })

        expect(addListener).not.toHaveBeenCalled()
    })
})
