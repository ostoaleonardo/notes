import { renderHook } from '@testing-library/react-native'

import { useWelcomeNote } from '../use-welcome-note'
import { parseFrontmatter } from '@notes/shared/utils/frontmatter'
import { STORAGE_KEYS } from '@/shared/constants/storage-keys'
import { STORAGE_BOOLEAN } from '@/shared/constants/storage-values'

const mockStorage = {
    getItem: jest.fn(),
    setItem: jest.fn()
}
const mockFileStorage = {
    scanMarkdownFiles: jest.fn(() => []),
    writeNoteFile: jest.fn()
}

jest.mock('../use-storage', () => ({
    useStorage: () => mockStorage
}))

jest.mock('../use-file-storage', () => ({
    useFileStorage: () => mockFileStorage
}))

jest.mock('@/shared/utils/welcome-note', () => ({
    getWelcomeNote: () => ({ title: 'Welcome', content: 'Hello there' })
}))

const setup = () => renderHook(() => useWelcomeNote())

describe('seed welcome note', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        mockStorage.getItem.mockResolvedValue(null)
        mockFileStorage.scanMarkdownFiles.mockReturnValue([])
    })

    test('writes the welcome note and returns its filename', async () => {
        const { result } = await setup()

        const created = await result.current.seedWelcomeNote('file:///repo')

        expect(created).toBe('Welcome.md')

        const [uri, , filename, content] = mockFileStorage.writeNoteFile.mock.calls[0]
        expect(uri).toBe('file:///repo')
        expect(filename).toBe('Welcome.md')
        expect(parseFrontmatter(content).body.trim()).toBe('Hello there')
    })

    test('marks the welcome note as created', async () => {
        const { result } = await setup()

        await result.current.seedWelcomeNote('file:///repo')

        expect(mockStorage.setItem).toHaveBeenCalledWith(
            STORAGE_KEYS.WELCOME_NOTE_CREATED,
            STORAGE_BOOLEAN.TRUE
        )
    })

    test('does nothing when it was already created', async () => {
        mockStorage.getItem.mockResolvedValue(STORAGE_BOOLEAN.TRUE)
        const { result } = await setup()

        const created = await result.current.seedWelcomeNote('file:///repo')

        expect(created).toBeNull()
        expect(mockFileStorage.writeNoteFile).not.toHaveBeenCalled()
    })

    test('picks a unique filename when the title is taken', async () => {
        mockFileStorage.scanMarkdownFiles.mockReturnValue([{ name: 'Welcome.md' }])
        const { result } = await setup()

        const created = await result.current.seedWelcomeNote('file:///repo')

        const filename = mockFileStorage.writeNoteFile.mock.calls[0][2]
        expect(filename).not.toBe('Welcome.md')
        expect(created).toBe(filename)
    })
})
