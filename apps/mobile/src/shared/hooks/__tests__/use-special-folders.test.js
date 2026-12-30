import { renderHook } from '@testing-library/react-native'

import { useSpecialFolders } from '../use-special-folders'
import { makeProps, repository } from '../__fixtures__/repository-props'
import RepositoryEngine from '@notes/repository-engine'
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

            expect(props.fileStorage.folderExists).toHaveBeenCalledWith('root', 'templates')
            expect(props.seedTemplates).not.toHaveBeenCalled()
        })

        test('seeds the folder when it is missing', async () => {
            const { props, api } = await setup()
            props.fileStorage.folderExists.mockImplementation((_id, path) => path === '')

            await api.ensureTemplatesFolder(repository)

            expect(props.seedTemplates).toHaveBeenCalledWith('root')
            expect(props.busyRef.current).toBe(false)
        })
        test('does not recreate the repository when its root is gone', async () => {
            const { props, api } = await setup()
            props.fileStorage.folderExists.mockReturnValue(false)

            await api.ensureTemplatesFolder(repository)

            expect(props.seedTemplates).not.toHaveBeenCalled()
        })
    })

    describe('ensure media folders', () => {
        const setting = { location: ATTACHMENT_LOCATIONS.SUBFOLDER, folderName: 'files' }

        test('asks the core for the target of the setting and the note folder', async () => {
            const { api } = await setup()
            RepositoryEngine.resolveAttachmentTarget.mockReturnValue('child/files')

            api.ensureAttachmentsFolder(repository, 'child', setting)

            expect(RepositoryEngine.resolveAttachmentTarget)
                .toHaveBeenCalledWith('subfolder', 'files', 'child')
        })

        test('ensures the folder the core resolved and returns its path', async () => {
            const { props, api } = await setup()
            RepositoryEngine.resolveAttachmentTarget.mockReturnValue('child/files')

            const path = api.ensureAttachmentsFolder(repository, 'child', setting)

            expect(path).toBe('child/files')
            expect(props.fileStorage.ensureFolder).toHaveBeenCalledWith('root', 'child/files')
        })
    })
})
