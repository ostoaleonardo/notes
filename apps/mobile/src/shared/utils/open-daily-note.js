import {
    findDailyNote,
    getDailyNoteTitle,
    planDailyNote,
    splitDailyNotePath
} from '@/shared/utils/daily-note'
import { noteBodies } from '@/shared/utils/note-body'
import { appendSharedContent } from '@/shared/utils/shared-note'

const appendToExisting = async (existing, append, updateNote) => {
    if (append) {
        await updateNote({
            ...existing,
            note: appendSharedContent(await noteBodies.get(existing), append)
        })
    }

    return existing.path
}

export const openDailyNote = async ({
    append,
    settings,
    language,
    notes,
    folders,
    folderExists,
    ensureSubfolders,
    getTemplate,
    renderTemplate,
    saveNote,
    updateNote,
    updateSettings,
    getDate
}) => {
    const { subfolders, title } = splitDailyNotePath(
        getDailyNoteTitle({ format: settings.format, language })
    )

    const plan = planDailyNote({
        title,
        subfolders,
        notes,
        folderPath: settings.folderPath,
        folders
    }, folderExists)

    if (!plan) return null
    if (plan.existing) return appendToExisting(plan.existing, append, updateNote)

    const targetPath = await ensureSubfolders(plan.folder.path, subfolders)

    const reached = findDailyNote(notes, targetPath, title)
    if (reached) return appendToExisting(reached, append, updateNote)

    const template = settings.template ? await getTemplate(settings.template) : null
    if (settings.template && !template) updateSettings({ template: '' })

    const rendered = template ? renderTemplate(template.content, title) : ''
    const note = append ? appendSharedContent(rendered, append) : rendered

    const { path } = await saveNote(
        { title, note, tags: [], createdAt: getDate() },
        targetPath
    )

    return path
}
