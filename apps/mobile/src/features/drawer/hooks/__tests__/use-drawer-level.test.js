import { BackHandler } from 'react-native'
import { act, renderHook } from '@testing-library/react-native'

import { useDrawerLevel } from '../use-drawer-level'

import { DRAWER_ITEM_TYPES } from '@/shared/constants/drawer-views'

const ROOT = { path: '', uri: 'content://root', name: 'Notes', parentPath: null }
const WORK = { path: 'Work', uri: 'content://root/Work', name: 'Work', parentPath: '' }
const PLANS = { path: 'Work/Plans', uri: 'content://root/Work/Plans', name: 'Plans', parentPath: 'Work' }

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
    useFolders: () => ({ folders: [ROOT, WORK, PLANS] })
}))
jest.mock('@/shared/hooks/use-utils', () => {
    const { useState } = require('react')

    return {
        useUtils: () => {
            const [drawerFolderPath, setDrawerFolderPath] = useState(null)
            return { drawerFolderPath, setDrawerFolderPath }
        }
    }
})

const note = (title, folderPath) => ({
    path: folderPath ? `${folderPath}/${title}.md` : `${title}.md`,
    title,
    folderPath
})

const setup = (props = {}) => renderHook(
    (hookProps) => useDrawerLevel(hookProps),
    { initialProps: { sort: null, drawerOpen: true, ...props } }
)

const rowTypes = (rows) => rows.map((row) => row.type)

describe('drawer level', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockNotes = [note('Idea', ''), note('Task', 'Work')]
        mockCurrentId = ''
    })

    test('starts at the repository root with its folders and notes', async () => {
        const { result } = await setup()

        expect(result.current.folderPath).toBe('')
        expect(result.current.isRoot).toBe(true)
        expect(result.current.hasFolders).toBe(true)
        expect(rowTypes(result.current.rows)).toEqual([DRAWER_ITEM_TYPES.REPOSITORY, DRAWER_ITEM_TYPES.NOTE])
    })

    test('enters a folder and goes back up one level', async () => {
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('Work'))

        expect(result.current.folderPath).toBe('Work')
        expect(result.current.isRoot).toBe(false)
        expect(rowTypes(result.current.rows)).toEqual([
            DRAWER_ITEM_TYPES.LEVEL,
            DRAWER_ITEM_TYPES.REPOSITORY,
            DRAWER_ITEM_TYPES.NOTE
        ])

        expect(result.current.entering).toBe('forward')

        await act(async () => result.current.onUpLevel())

        expect(result.current.folderPath).toBe('')
        expect(result.current.entering).toBe('back')
    })

    test('opens the folder of the current note', async () => {
        mockCurrentId = 'Work/Task.md'

        const { result } = await setup()

        expect(result.current.folderPath).toBe('Work')
    })

    test('falls back to the root when the folder no longer exists', async () => {
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('deleted'))

        expect(result.current.folderPath).toBe('')
    })

    test('goes up a level on the hardware back button while open in a subfolder', async () => {
        const addListener = jest.spyOn(BackHandler, 'addEventListener')
        const { result } = await setup()

        await act(async () => result.current.onEnterFolder('Work/Plans'))
        const [, onBack] = addListener.mock.calls.at(-1)

        let handled
        await act(async () => { handled = onBack() })

        expect(handled).toBe(true)
        expect(result.current.folderPath).toBe('Work')
    })

    test('leaves the back button alone at the root or with the drawer closed', async () => {
        const addListener = jest.spyOn(BackHandler, 'addEventListener')
        const { result, rerender } = await setup()

        expect(addListener).not.toHaveBeenCalled()

        await act(async () => result.current.onEnterFolder('Work'))
        addListener.mockClear()
        await rerender({ sort: null, drawerOpen: false })

        expect(addListener).not.toHaveBeenCalled()
    })
})
