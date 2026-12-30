import { act, renderHook, waitFor } from '@testing-library/react-native'

import { useSearches } from '../use-searches'

import { RECENT_SEARCHES_LIMIT } from '../../../../../jest/core-state'

const mockFileStorage = {
    readState: jest.fn(),
    writeState: jest.fn(),
    updateState: (...args) => require('../../../../../jest/fake-update-state').updateState(mockFileStorage, ...args)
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
    const hook = await renderHook(() => useSearches())
    await waitFor(() => expect(mockFileStorage.readState).toHaveBeenCalled())
    return hook
}

const lastWrite = () => mockFileStorage.writeState.mock.calls.at(-1)[2]

describe('searches of the active repository', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockFolders.activeRepository = { id: 'root' }
        mockFileStorage.writeState.mockResolvedValue()
    })

    test('loads saved and recent searches from searches.json', async () => {
        const { result } = await setup({
            saved: [{ query: 'tag:work', matchCase: true }],
            recent: ['a']
        })

        await waitFor(() => expect(result.current.recent).toEqual(['a']))
        expect(result.current.saved).toEqual([{ query: 'tag:work', matchCase: true }])
        expect(mockFileStorage.readState).toHaveBeenCalledWith('root', 'searches.json', null)
    })

    test('saves a search and writes it', async () => {
        const { result } = await setup()

        await act(async () => result.current.toggleSaved('tag:work', true))

        expect(lastWrite().saved).toEqual([{ query: 'tag:work', matchCase: true }])
    })

    test('removes a saved search', async () => {
        const { result } = await setup({ saved: [{ query: 'a', matchCase: false }] })
        await waitFor(() => expect(result.current.saved).toHaveLength(1))

        await act(async () => result.current.removeSaved('a'))

        expect(lastWrite().saved).toEqual([])
    })

    test('registers a recent search at the front and caps the list', async () => {
        const recent = Array.from({ length: RECENT_SEARCHES_LIMIT }, (_, index) => `q${index}`)
        const { result } = await setup({ recent })
        await waitFor(() => expect(result.current.recent).toHaveLength(RECENT_SEARCHES_LIMIT))

        await act(async () => result.current.registerRecent('new'))

        expect(lastWrite().recent).toHaveLength(RECENT_SEARCHES_LIMIT)
        expect(lastWrite().recent[0]).toBe('new')
    })

    test('removes a recent search', async () => {
        const { result } = await setup({ recent: ['a', 'b'] })
        await waitFor(() => expect(result.current.recent).toHaveLength(2))

        await act(async () => result.current.removeRecent('a'))

        expect(lastWrite().recent).toEqual(['b'])
    })

    test('loads the search options from searches.json', async () => {
        const { result } = await setup({ sort: 'name-desc', matchCase: true, moreContext: true })

        await waitFor(() => expect(result.current.sort).toBe('name-desc'))
        expect(result.current.matchCase).toBe(true)
        expect(result.current.moreContext).toBe(true)
    })

    test('writes the search options', async () => {
        const { result } = await setup()

        await act(async () => result.current.setSort('name-desc'))
        await act(async () => result.current.setMatchCase(true))
        await act(async () => result.current.setMoreContext(true))

        expect(lastWrite()).toMatchObject({
            sort: 'name-desc',
            matchCase: true,
            moreContext: true
        })
    })
})
