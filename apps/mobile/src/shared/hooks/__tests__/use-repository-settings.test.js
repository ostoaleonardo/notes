import { renderHook } from '@testing-library/react-native'

import { useRepositorySettings } from '../use-repository-settings'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

const mockSetSettings = jest.fn()
let mockValues = {}

jest.mock('../use-settings', () => ({
    useSettings: () => ({ values: mockValues, setSettings: mockSetSettings })
}))

beforeEach(() => {
    jest.clearAllMocks()
    mockValues = {
        [SETTING_KEYS.NEW_FILE_LOCATION]: 'folder',
        [SETTING_KEYS.NEW_FILE_FOLDER_PATH]: 'Work',
        [SETTING_KEYS.ATTACHMENT_FOLDER_PATH]: 'attachments',
        [SETTING_KEYS.USE_MARKDOWN_LINKS]: true,
        [SETTING_KEYS.ALWAYS_UPDATE_LINKS]: false
    }
})

describe('repository settings', () => {
    test('exposes the settings by their repository names', async () => {
        const { result } = await renderHook(() => useRepositorySettings())

        expect(result.current.settings).toEqual({
            newFileLocation: 'folder',
            newFileFolderPath: 'Work',
            attachmentFolderPath: 'attachments',
            useMarkdownLinks: true,
            alwaysUpdateLinks: false
        })
    })

    test('translates an update to setting keys in a single write', async () => {
        const { result } = await renderHook(() => useRepositorySettings())

        result.current.updateSettings({ alwaysUpdateLinks: true, newFileLocation: 'root' })

        expect(mockSetSettings).toHaveBeenCalledTimes(1)
        expect(mockSetSettings).toHaveBeenCalledWith({
            [SETTING_KEYS.ALWAYS_UPDATE_LINKS]: true,
            [SETTING_KEYS.NEW_FILE_LOCATION]: 'root'
        })
    })
})
