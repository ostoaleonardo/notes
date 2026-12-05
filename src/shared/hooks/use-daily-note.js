import { useCallback, useMemo, useRef } from 'react'

import { useLatestRef } from '@/ui/hooks/use-latest-ref'
import { useNotes } from './use-notes'
import { useFolders } from './use-folders'
import { useTemplates } from './use-templates'
import { useLanguage } from './use-language'
import { useDailyNoteSettings } from './use-daily-note-settings'
import { useFileStorage } from './use-file-storage'
import { getDate } from '@/shared/utils/date'
import { getDailyNoteTitle, planDailyNote } from '@/shared/utils/daily-note'
import { noteBodies } from '@/shared/utils/note-body'
import { appendSharedContent } from '@/shared/utils/shared-note'
import { renderTemplate } from '@/shared/utils/render-template'
import { buildFolderIdByPath } from '@/shared/utils/note-ids'

export function useDailyNote() {
    const { getTemplate } = useTemplates()
    const { settings, updateSettings } = useDailyNoteSettings()
    const { currentLanguage } = useLanguage()
    const { directoryExists } = useFileStorage()
    const { notes, saveNote, updateNote } = useNotes()
    const { activeFolder, activeFolderTree, getDescendants } = useFolders()
    const busy = useRef(false)
    const folderIdByPath = useMemo(() => buildFolderIdByPath(activeFolderTree), [activeFolderTree])

    const open = async ({ append } = {}) => {
        if (busy.current || !activeFolder) return null

        busy.current = true

        const run = async () => {
            const folderId = folderIdByPath.get(settings.folderPath)
            const templateFilename = settings.template

            const title = getDailyNoteTitle()
            const plan = planDailyNote({
                title,
                notes,
                folderId,
                activeFolder,
                descendants: getDescendants(activeFolder.id)
            }, directoryExists)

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

        const rendered = template ? renderTemplate(template.content, { title, language: currentLanguage }) : ''
        const note = append ? appendSharedContent(rendered, append) : rendered

        const { path } = await saveNote(
            { title, note, tags: [], createdAt: getDate() },
            plan.folder.id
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
