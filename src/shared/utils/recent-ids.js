import { isTemplatePath, templateFilenameOf } from '@/shared/utils/template-path'

export const getRecentIds = (pinned, recent, notes, templates) => {
    const ids = [...pinned, ...recent.filter((id) => !pinned.has(id))]

    return ids.filter((id) => {
        if (isTemplatePath(id)) {
            const filename = templateFilenameOf(id)
            return templates.some((entry) => entry.filename === filename)
        }

        return notes.some((entry) => entry.path === id)
    })
}
