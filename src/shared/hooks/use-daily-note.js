import { useCallback, useRef } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { useTemplates } from './use-templates'
import { useRenderTemplate } from './use-render-template'
import { useLanguage } from './use-language'
import { useDailyNoteSettings } from './use-daily-note-settings'
import { useFileStorage } from './use-file-storage'
import { getDate } from '@/shared/utils/date'
import { getDailyNoteTitle, planDailyNote } from '@/shared/utils/daily-note'
import { noteBodies } from '@/shared/utils/note-body'
import { appendSharedContent } from '@/shared/utils/shared-note'

export function useDailyNote() {
    const { getTemplate } = useTemplates()
    const { settings, updateSettings } = useDailyNoteSettings()
    const renderTemplate = useRenderTemplate()
    const { currentLanguage } = useLanguage()
    const { folderExists } = useFileStorage()
    const { notes, saveNote, updateNote } = useNotes()
    const { activeRepository, folders } = useFolders()
    const busy = useRef(false)

    const open = async ({ append } = {}) => {
        if (busy.current || !activeRepository) return null

        busy.current = true

        const run = async () => {
            const templateFilename = settings.template

            const title = getDailyNoteTitle({ format: settings.format, language: currentLanguage })
            const plan = planDailyNote({
                title,
                notes,
                folderPath: settings.folderPath,
                folders
            }, folderExists)

            if (!plan) return null

            if (plan.existing) {
                if (append) {
                    await updateNote({
                        ...plan.existing,
                        note: appendSharedContent(await noteBodies.get(plan.existing), append)
                    })
                }

                return plan.existing.path
            }

            const template = templateFilename ? await getTemplate(templateFilename) : null
            if (templateFilename && !template) updateSettings({ template: '' })

            const rendered = template ? renderTemplate(template.content, title) : ''
            const note = append ? appendSharedContent(rendered, append) : rendered

            const { path } = await saveNote(
                { title, note, tags: [], createdAt: getDate() },
                plan.folder.path
            )

            return path
        }

        return run().finally(() => {
            busy.current = false
        })
    }

    const latest = useLatestRef(open)

    return useCallback((options) => latest.current(options), [latest])
}
