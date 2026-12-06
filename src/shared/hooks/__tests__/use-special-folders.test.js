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
        test('returns the existing folder without creating it', async () => {
            const { props, api } = await setup()
            props.fileStorage.findDirectory.mockReturnValue({ uri: 'file:///root/templates' })

            const uri = await api.ensureTemplatesFolder(repository)

            expect(uri).toBe('file:///root/templates')
            expect(props.fileStorage.getOrCreateTemplatesFolder).not.toHaveBeenCalled()
        })

        test('creates and seeds the folder when it is missing', async () => {
            const { props, api } = await setup()

            const uri = await api.ensureTemplatesFolder(repository)

            expect(uri).toBe('file:///root/templates')
            expect(props.seedTemplates).toHaveBeenCalledWith('file:///root/templates')
            expect(props.busyRef.current).toBe(false)
        })
    })

    describe('ensure media folders', () => {
        const folder = { path: 'child', uri: 'file:///root/child' }

        test('returns the images folder of the repository', async () => {
            const { api } = await setup()

            expect(api.ensureImagesFolder(repository)).toBe('file:///root/images')
        })

        test('returns the parent uri when the location has no folder name', async () => {
            const { api } = await setup()

            const uri = api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.REPOSITORY,
                folderName: 'files'
            })

            expect(uri).toBe('file:///root')
        })

        test('reuses an existing attachments folder', async () => {
            const { props, api } = await setup()
            props.fileStorage.findDirectory.mockReturnValue({ uri: 'file:///root/files' })

            const uri = api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.FOLDER,
                folderName: 'files'
            })

            expect(uri).toBe('file:///root/files')
            expect(props.fileStorage.createSubdirectory).not.toHaveBeenCalled()
        })

        test('creates the attachments folder when it does not exist', async () => {
            const { props, api } = await setup()

            const uri = api.ensureAttachmentsFolder(repository, folder, {
                location: ATTACHMENT_LOCATIONS.SUBFOLDER,
                folderName: 'files'
            })

            expect(uri).toBe('file:///root/child/files')
            expect(props.fileStorage.createSubdirectory)
                .toHaveBeenCalledWith('file:///root/child', 'files')
        })
    })
})
