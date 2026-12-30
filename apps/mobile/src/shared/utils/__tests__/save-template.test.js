import { saveTemplate } from '../save-template'

import { DUPLICATE_TITLE_ERROR } from '@/shared/constants/note-errors'

const request = {
    repositoryId: 'repo',
    path: 'Dev/plan.md',
    title: 'Road',
    content: 'text'
}

const storage = (result) => ({ saveTemplateFile: jest.fn(async () => result) })

describe('saving a template', () => {
    test('addresses the file inside its templates folder', async () => {
        const fileStorage = storage({ status: 'saved', filename: 'Road.md' })

        expect(await saveTemplate(request, fileStorage)).toBe('Dev/Road.md')
        expect(fileStorage.saveTemplateFile).toHaveBeenCalledWith({
            repositoryId: 'repo',
            folderPath: 'templates/Dev',
            filename: 'plan.md',
            title: 'Road',
            content: 'text'
        })
    })

    test('saves nothing for a template that no longer exists', async () => {
        expect(await saveTemplate(request, storage({ status: 'missing' }))).toBeNull()
    })

    test('reports a rejected name as a duplicate title', async () => {
        const fileStorage = storage({ status: 'duplicateTitle' })

        await expect(saveTemplate(request, fileStorage))
            .rejects.toMatchObject({ code: DUPLICATE_TITLE_ERROR })
    })
})
