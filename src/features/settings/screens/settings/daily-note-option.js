import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SelectOption } from './select-option'
import { PositionGroup } from '@/ui/position-group'

import { useDailyNoteSettings } from '@/shared/hooks/use-daily-note-settings'
import { useFolders } from '@/shared/hooks/use-folders'
import { useTemplates } from '@/shared/hooks/use-templates'
import { useFolderOptions } from '@/features/settings/hooks/use-folder-options'
import { buildFolderIdByPath } from '@/shared/utils/note-ids'
import { buildFolderPathById } from '@/shared/utils/note-path'
import { dailyNoteFolderPath } from '@/shared/utils/daily-note-settings'
import { logError } from '@/shared/utils/log-error'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { TEST_IDS } from '@/shared/constants/test-ids'

export const DailyNoteOption = () => {
    const { t } = useTranslation()
    const { settings, updateSettings } = useDailyNoteSettings()
    const { activeFolder, activeFolderTree } = useFolders()
    const { listTemplates } = useTemplates()

    const [templates, setTemplates] = useState([])

    const pathById = useMemo(() => buildFolderPathById(activeFolderTree), [activeFolderTree])
    const folderIdByPath = useMemo(() => buildFolderIdByPath(activeFolderTree), [activeFolderTree])

    const folderId = settings.folderPath ? folderIdByPath.get(settings.folderPath) ?? '' : ''
    const folder = useFolderOptions(folderId, t('settings.daily_note.folder.root'))

    useEffect(() => {
        if (!activeFolder) return

        let cancelled = false
        listTemplates({ withContent: false })
            .then((value) => {
                if (!cancelled) setTemplates(value)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LISTING_TEMPLATES, error))

        return () => { cancelled = true }
    }, [activeFolder, listTemplates])

    const onSelectFolder = useCallback((id) => {
        updateSettings({ folderPath: dailyNoteFolderPath(id, activeFolder?.id, pathById) })
    }, [updateSettings, activeFolder, pathById])

    const onSelectTemplate = useCallback((filename) => {
        updateSettings({ template: filename })
    }, [updateSettings])

    const templateItems = useMemo(() => [
        { value: '', title: t('settings.daily_note.template.none') },
        ...templates.map((template) => ({
            value: template.filename,
            title: t(`templates.names.${template.name}`, template.name)
        }))
    ], [templates, t])

    const selectedTemplate = templates.find((template) => template.filename === settings.template)

    return (
        <PositionGroup>
            <SelectOption
                title={t('settings.daily_note.folder.title')}
                description={folder.description}
                items={folder.items}
                selectedValue={folder.selectedValue}
                onSelect={onSelectFolder}
                testID={TEST_IDS.SETTING_DAILY_NOTE_FOLDER}
            />
            <SelectOption
                title={t('settings.daily_note.template.title')}
                description={selectedTemplate
                    ? t(`templates.names.${selectedTemplate.name}`, selectedTemplate.name)
                    : t('settings.daily_note.template.none')}
                items={templateItems}
                selectedValue={settings.template}
                onSelect={onSelectTemplate}
                testID={TEST_IDS.SETTING_DAILY_NOTE_TEMPLATE}
            />
        </PositionGroup>
    )
}
