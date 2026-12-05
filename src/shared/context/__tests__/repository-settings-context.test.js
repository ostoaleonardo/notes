import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import {
    RepositorySettingsContext,
    RepositorySettingsProvider
} from '../repository-settings-context'

import { DEFAULT_REPOSITORY_SETTINGS } from '@/shared/constants/repository-settings'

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

const setup = async (stored = {}) => {
    mockFileStorage.readState.mockResolvedValue(stored)
    const hook = await renderHook(() => useContext(RepositorySettingsContext), {
        wrapper: RepositorySettingsProvider
    })
    await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())
    return hook
}

const lastWrite = () => mockFileStorage.writeState.mock.calls.at(-1)[2]

describe('settings of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeFolderTree = [{ id: 'root', uri: ROOT_URI, parentId: null }]
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('starts with the default settings', async () => {
        const { result } = await setup()

        expect(result.current.settings).toMatchObject(DEFAULT_REPOSITORY_SETTINGS)
    })

    test('loads the settings from repository.json', async () => {
        const { result } = await setup({ useMarkdownLinks: true, attachmentFolderPath: '/' })

        await waitFor(() => expect(result.current.settings.useMarkdownLinks).toBe(true))
        expect(result.current.settings.attachmentFolderPath).toBe('/')
        expect(mockFileStorage.readState).toHaveBeenCalledWith(ROOT_URI, 'repository.json', {})
    })

    test('merges a patch and writes the whole file', async () => {
        const { result } = await setup({ newLinkFormat: 'shortest' })

        await act(async () => result.current.updateSettings({ alwaysUpdateLinks: true }))

        expect(result.current.settings.alwaysUpdateLinks).toBe(true)
        expect(lastWrite()).toEqual({
            ...DEFAULT_REPOSITORY_SETTINGS,
            alwaysUpdateLinks: true,
            newLinkFormat: 'shortest'
        })
    })

    test('does not write when the patch changes nothing', async () => {
        const { result } = await setup()

        await act(async () => result.current.updateSettings({ useMarkdownLinks: false }))

        expect(mockFileStorage.writeState).not.toHaveBeenCalled()
    })
})
