import { act, renderHook, waitFor } from '@testing-library/react-native'

import { SettingsProvider } from '../settings-context'
import { useSettings } from '@/shared/hooks/use-settings'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

const mockFileStorage = {
    readState: jest.fn(),
    writeState: jest.fn()
}

const mockFolders = { activeFolderTree: [] }

jest.mock('@/shared/hooks/use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))

jest.mock('@/shared/hooks/use-folders', () => ({
    useFolders: () => mockFolders
}))

jest.mock('@/shared/utils/log-error', () => ({
    logError: jest.fn()
}))

const ROOT_URI = 'content://repo'

const setup = async (files = {}) => {
    mockFileStorage.readState.mockImplementation(async (_root, file) => files[file] ?? {})
    const hook = await renderHook(() => useSettings(), { wrapper: SettingsProvider })
    await waitFor(() => expect(hook.result.current.loaded).toBe(true))
    return hook
}

const writesTo = (file) => mockFileStorage.writeState.mock.calls
    .filter(([, name]) => name === file)
    .map(([, , data]) => data)

describe('settings of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeFolderTree = [{ id: 'root', uri: ROOT_URI, parentId: null }]
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('loads each setting from its own file', async () => {
        const { result } = await setup({
            'appearance.json': { theme: 'dark' },
            'app.json': { startupBehavior: 'daily' },
            'file-recovery.json': { interval: '15' },
            'workspace.json': { searchSort: 'name-desc' }
        })

        await waitFor(() => expect(result.current.values[SETTING_KEYS.THEME]).toBe('dark'))
        expect(result.current.values[SETTING_KEYS.STARTUP_BEHAVIOR]).toBe('daily')
        expect(result.current.values[SETTING_KEYS.HISTORY_INTERVAL]).toBe('15')
        expect(result.current.values[SETTING_KEYS.SEARCH_SORT]).toBe('name-desc')
    })

    test('uses the defaults for a file that does not exist yet', async () => {
        const { result } = await setup()

        expect(result.current.values[SETTING_KEYS.THEME]).toBe('system')
        expect(result.current.values[SETTING_KEYS.STARTUP_BEHAVIOR]).toBe('last')
    })

    test('writes a changed setting only to its own file', async () => {
        const { result } = await setup({ 'appearance.json': { custom: true } })

        await act(async () => result.current.setSetting(SETTING_KEYS.THEME, 'dark'))

        expect(writesTo('appearance.json')).toEqual([
            { custom: true, theme: 'dark', accent: 'white', headingFont: 'ntype82' }
        ])
        expect(writesTo('app.json')).toEqual([])
    })

    test('does not write when the value is the same', async () => {
        const { result } = await setup()

        await act(async () => result.current.setSetting(SETTING_KEYS.THEME, 'system'))

        expect(mockFileStorage.writeState).not.toHaveBeenCalled()
    })

    test('is loaded without reading anything when there is no repository', async () => {
        mockFolders.activeFolderTree = []

        const { result } = await setup()

        expect(result.current.loaded).toBe(true)
        expect(mockFileStorage.readState).not.toHaveBeenCalled()
    })
})
