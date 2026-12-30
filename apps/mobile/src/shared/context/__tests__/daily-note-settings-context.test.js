import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import {
    DailyNoteSettingsContext,
    DailyNoteSettingsProvider
} from '../daily-note-settings-context'

const mockFileStorage = {
    readState: jest.fn(),
    writeState: jest.fn(),
    updateState: (...args) => require('../../../../jest/fake-update-state').updateState(mockFileStorage, ...args)
}

const mockFolders = { activeRepository: null }

jest.mock('@/shared/hooks/use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => mockFolders
}))

jest.mock('@notes/shared/utils/log-error', () => ({
    logError: jest.fn()
}))


const setup = async (stored = {}) => {
    mockFileStorage.readState.mockResolvedValue(stored)
    const hook = await renderHook(() => useContext(DailyNoteSettingsContext), {
        wrapper: DailyNoteSettingsProvider
    })
    await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())
    return hook
}

const lastWrite = () => mockFileStorage.writeState.mock.calls.at(-1)[2]

describe('daily note settings of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeRepository = { id: 'root' }
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('loads the settings from daily-notes.json', async () => {
        const { result } = await setup({ folder: 'Journal', template: 'daily.md' })

        await waitFor(() => expect(result.current.settings.folderPath).toBe('Journal'))
        expect(result.current.settings.template).toBe('daily.md')
        expect(mockFileStorage.readState).toHaveBeenCalledWith('root', 'daily-notes.json', null)
    })

    test('merges a patch and writes the whole file', async () => {
        const { result } = await setup({ mood: 'calm' })

        await act(async () => result.current.updateSettings({ template: 'daily.md' }))

        expect(lastWrite()).toEqual({
            folder: '',
            format: 'YYYY-MM-DD',
            template: 'daily.md',
            mood: 'calm'
        })
    })

    test('does not write when the patch changes nothing', async () => {
        const { result } = await setup()

        await act(async () => result.current.updateSettings({ template: '' }))

        expect(mockFileStorage.writeState).not.toHaveBeenCalled()
    })
})
