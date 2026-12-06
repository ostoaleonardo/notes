import { renderHook } from '@testing-library/react-native'

import { useSpecialFolders } from '../use-special-folders'
import { makeProps, repository } from '../__fixtures__/repository-props'
import { ATTACHMENT_LOCATIONS } from '@/shared/constants/attachments'

const setup = async (overrides) => {
    const props = makeProps(overrides)
    const { result } = await renderHook(() => useSpecialFolders(props))
    return { props, api: result.current }
}

describe('special folders', () => {
    beforeEach(() => {
        jest.clearAllMocks()
        jest.spyOn(console, 'warn').mockImplementation(() => {})
    })

    afterEach(() => {
        console.warn.mockRestore()
    })

    describe('ensure templates folder', () => {
        test('does not seed the folder when it already exists', async () => {
            const { props, api } = await setup()
            props.fileStorage.folderExists.mockReturnValue(true)

            await api.ensureTemplatesFolder(repository)

            expect(props.fileStorage.folderExists).toHaveBeenCalledWith('file:///root', 'templates')
            expect(props.seedTemplates).not.toHaveBeenCalled()
        })

        test('seeds the folder when it is missing', async () => {
            const { props, api } = await setup()

            await api.ensureTemplatesFolder(repository)

            expect(props.seedTemplates).toHaveBeenCalledWith('file:///root')
            expect(props.busyRef.current).toBe(false)
        })
    })

    describe('ensure media folders', () => {
        const folder = { path: 'child', uri: 'file:///root/child' }

        test('returns the images folder of the repository', async () => {
            const { api } = await setup()

            expect(api.ensureImagesFolder(repository)).toBe('file:///root/images')
        })

        test('uses the note folder for the same folder location', async () => {
            const { props, api } = await setup()

            api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.SAME_FOLDER,
                folderName: 'files'
            })

            expect(props.fileStorage.ensureFolder).toHaveBeenCalledWith('file:///root', 'child')
        })

        test('ensures an attachments folder at the repository root', async () => {
            const { api } = await setup()

            const uri = api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.FOLDER,
                folderName: 'files'
            })

            expect(uri).toBe('file:///root/files')
        })

        test('ensures the attachments folder inside the note folder', async () => {
            const { props, api } = await setup()

            const uri = api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.SUBFOLDER,
                folderName: 'files'
            })

            expect(uri).toBe('file:///root/child/files')
            expect(props.fileStorage.ensureFolder)
                .toHaveBeenCalledWith('file:///root', 'child/files')
        })
    })
})
