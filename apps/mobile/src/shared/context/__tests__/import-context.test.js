import { useContext } from 'react'
import { act, renderHook } from '@testing-library/react-native'

import { showSnackbar } from '@/ui/snackbar/snackbar-host'

import { ImportContext, ImportProvider } from '../import-context'

const mockSaveNote = jest.fn(async () => ({ path: 'repo/Note.md', filename: 'Note.md' }))
const mockPush = jest.fn()
const mockLinking = { getInitialURL: jest.fn(), addEventListener: jest.fn() }
let mockLoading = false
let mockTakeOnce = true

jest.mock('@react-native-async-storage/async-storage', () => ({
    default: {}
}))
jest.mock('expo-linking', () => ({
    getInitialURL: (...args) => mockLinking.getInitialURL(...args),
    addEventListener: (...args) => mockLinking.addEventListener(...args)
}))
jest.mock('@/shared/utils/startup-session', () => ({
    takeOnce: () => mockTakeOnce
}))
jest.mock('expo-file-system', () => ({
    File: jest.fn().mockImplementation((url) => ({
        name: url.split('/').pop(),
        size: global.__mockFileSize,
        bytes: async () => new TextEncoder().encode(global.__mockFileText)
    }))
}))
jest.mock('@/ui/snackbar/snackbar-host', () => ({ showSnackbar: jest.fn() }))
jest.mock('expo-router', () => ({
    useRouter: () => ({ push: mockPush })
}))
jest.mock('../../hooks/use-notes', () => ({
    useNotes: () => ({ saveNote: mockSaveNote, loading: mockLoading })
}))

const renderImportContext = () =>
    renderHook(() => useContext(ImportContext), { wrapper: ImportProvider })

const flush = () => act(async () => {})

beforeEach(() => {
    jest.clearAllMocks()
    mockLoading = false
    mockTakeOnce = true
    global.__mockFileText = 'content'
    global.__mockFileSize = undefined
    mockLinking.getInitialURL.mockResolvedValue(null)
    mockLinking.addEventListener.mockReturnValue({ remove: jest.fn() })
})

describe('import file', () => {
    test('saves the file body as the note, with no tags, when it has no frontmatter', async () => {
        global.__mockFileText = 'Just a plain note'
        const { result } = await renderImportContext()

        await act(async () => {
            await result.current.importFile('content://picked/Note.md')
        })

        expect(mockSaveNote).toHaveBeenCalledWith(expect.objectContaining({
            note: 'Just a plain note',
            tags: []
        }), undefined)
    })

    test('strips frontmatter from the body and collects its tags', async () => {
        global.__mockFileText = '---\ntags:\n  - personal\n  - work\n---\n\nActual content'
        const { result } = await renderImportContext()

        await act(async () => {
            await result.current.importFile('content://picked/Note.md')
        })

        expect(mockSaveNote).toHaveBeenCalledWith(expect.objectContaining({
            note: 'Actual content',
            tags: ['personal', 'work']
        }), undefined)
    })

    test('derives the title from the file name when none is provided', async () => {
        global.__mockFileText = 'content'
        const { result } = await renderImportContext()

        await act(async () => {
            await result.current.importFile('content://picked/My Note.md')
        })

        expect(mockSaveNote).toHaveBeenCalledWith(expect.objectContaining({ title: 'My Note' }), undefined)
    })

    test('saves into the given folder', async () => {
        global.__mockFileText = 'content'
        const { result } = await renderImportContext()

        await act(async () => {
            await result.current.importFile('content://picked/Note.md', 'Note.md', 'folder-1')
        })

        expect(mockSaveNote).toHaveBeenCalledWith(expect.anything(), 'folder-1')
    })
})

describe('files opened from outside the app', () => {
    test('imports the file the app was launched with', async () => {
        mockLinking.getInitialURL.mockResolvedValue('content://provider/Launch.md')

        await renderImportContext()
        await flush()

        expect(mockSaveNote).toHaveBeenCalledWith(
            expect.objectContaining({ title: 'Launch' }),
            undefined
        )
    })

    test('does not import the launch file a second time', async () => {
        mockLinking.getInitialURL.mockResolvedValue('content://provider/Launch.md')
        mockTakeOnce = false

        await renderImportContext()
        await flush()

        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('waits for the repository to load before importing the launch file', async () => {
        mockLinking.getInitialURL.mockResolvedValue('content://provider/Launch.md')
        mockLoading = true

        const { rerender } = await renderImportContext()
        await flush()

        expect(mockSaveNote).not.toHaveBeenCalled()

        mockLoading = false
        await rerender({})
        await flush()

        expect(mockSaveNote).toHaveBeenCalledTimes(1)
    })

    test('imports a content file received while the app is open', async () => {
        await renderImportContext()
        await flush()
        const [, listener] = mockLinking.addEventListener.mock.calls[0]

        await act(async () => {
            listener({ url: 'content://provider/Shared.md' })
        })

        expect(mockSaveNote).toHaveBeenCalledTimes(1)
    })

    test('ignores a file url received while the app is open', async () => {
        await renderImportContext()
        await flush()
        const [, listener] = mockLinking.addEventListener.mock.calls[0]

        await act(async () => {
            listener({ url: 'file:///data/data/app/databases/storage' })
        })

        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('ignores a file url the app was launched with', async () => {
        mockLinking.getInitialURL.mockResolvedValue('file:///sdcard/Note.md')

        await renderImportContext()
        await flush()

        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('does not import a file above the size limit', async () => {
        global.__mockFileSize = 6 * 1024 * 1024
        const { result } = await renderImportContext()
        await flush()

        await act(async () => {
            await result.current.importFile('content://picked/Big.md')
        })

        expect(mockSaveNote).not.toHaveBeenCalled()
    })

    test('tells the user the file is too large', async () => {
        global.__mockFileSize = 6 * 1024 * 1024
        const { result } = await renderImportContext()
        await flush()

        await act(async () => {
            await result.current.importFile('content://picked/Big.md')
        })

        expect(showSnackbar).toHaveBeenCalledWith('message.import.too_large')
    })
})
