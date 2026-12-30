import { joinTemplatePath, splitTemplatePath, templatesFolderOf } from '@/shared/utils/template-path'

import { DUPLICATE_TITLE_ERROR, PLAN_STATUS, SAVE_STATUS } from '@/shared/constants/note-errors'

export const saveTemplate = async ({ repositoryId, path, title, content }, fileStorage) => {
    const { dir, base } = splitTemplatePath(path)
    const saved = await fileStorage.saveTemplateFile({
        repositoryId,
        folderPath: templatesFolderOf(dir),
        filename: base,
        title,
        content
    })

    if (saved.status === PLAN_STATUS.DUPLICATE_TITLE) {
        const error = new Error('A template with this name already exists')
        error.code = DUPLICATE_TITLE_ERROR
        throw error
    }

    return saved.status === SAVE_STATUS.SAVED ? joinTemplatePath(dir, saved.filename) : null
}
