import { useContext } from 'react'
import { act, renderHook, waitFor } from '@testing-library/react-native'

import { UtilsContext, UtilsProvider } from '../utils-context'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'

const mockStorage = {
    getItem: jest.fn()
}

jest.mock('@/shared/hooks/use-storage', () => ({
    useStorage: () => mockStorage
}))

const stubStorage = (values) => {
    mockStorage.getItem.mockImplementation(async (key) => values[key] ?? null)
}

const setup = () => renderHook(() => useContext(UtilsContext), { wrapper: UtilsProvider })

describe('utils context', () => {
    beforeEach(() => {
        jest.clearAllMocks()
    })

    test('starts with an empty collapsed set', async () => {
        stubStorage({})

        const { result } = await setup()

        expect(result.current.collapsedFolders.size).toBe(0)
    })

    test('loads collapsed folders from storage', async () => {
        stubStorage({
            [STORAGE_KEYS.COLLAPSED_FOLDERS]: JSON.stringify(['x'])
        })

        const { result } = await setup()

        await waitFor(() => expect(result.current.collapsedFolders).toEqual(new Set(['x'])))
    })

    test('exposes a setter that updates the collapsed set', async () => {
        stubStorage({})
        const { result } = await setup()

        await act(async () => result.current.setCollapsedFolders(new Set(['f'])))

        expect(result.current.collapsedFolders).toEqual(new Set(['f']))
    })
})
