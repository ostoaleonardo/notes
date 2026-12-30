import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { SelectOption } from './select-option'
import { PositionGroup } from '@/ui/position-group'
import { FormatDialog } from './format-dialog'
import { FormatTokenSheet } from '@/shared/components/format-token-sheet'

import { useDailyNoteSettings } from '@/shared/hooks/use-daily-note-settings'
import { useFolders } from '@/shared/hooks/use-folders'
import { useTemplates } from '@/shared/hooks/use-templates'
import { useFolderOptions } from '@/features/settings/hooks/use-folder-options'
import { logError } from '@notes/shared/utils/log-error'
import { getDailyNoteTitle } from '@/shared/utils/daily-note'
import { formatDate } from '@/shared/utils/format-date'
import { useLanguage } from '@/shared/hooks/use-language'

import { CalendarClock } from '@/icons/calendar-clock'

import { DEFAULT_DAILY_NOTE_SETTINGS } from '@/shared/constants/daily-note-settings'
import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { TEST_IDS } from '@notes/shared/constants/test-ids'
import {
    CUSTOM_FORMAT,
    DAILY_NOTE_FORMAT_PRESETS
} from '@/features/settings/constants/daily-note-formats'

export const DailyNoteOption = () => {
    const { t } = useTranslation()
    const { settings, updateSettings } = useDailyNoteSettings()
    const { activeRepository } = useFolders()
    const { listTemplates } = useTemplates()

    const { currentLanguage } = useLanguage()

    const [templates, setTemplates] = useState([])
    const [formatDialog, setFormatDialog] = useState(false)
    const [tokens, setTokens] = useState(false)

    const folder = useFolderOptions(settings.folderPath, t('settings.daily_note.folder.root'))

    useEffect(() => {
        if (!activeRepository) return

        let cancelled = false
        listTemplates({ withContent: false })
            .then((value) => {
                if (!cancelled) setTemplates(value)
            })
            .catch((error) => logError(LOG_MESSAGES.ERROR_LISTING_TEMPLATES, error))

        return () => { cancelled = true }
    }, [activeRepository, listTemplates])

    const onSelectFolder = useCallback((path) => {
        updateSettings({ folderPath: path })
    }, [updateSettings])

    const onSaveFormat = useCallback((format) => {
        updateSettings({ format: format || DEFAULT_DAILY_NOTE_SETTINGS.format })
        setFormatDialog(false)
    }, [updateSettings])

    const onSelectFormat = useCallback((format) => {
        if (format === CUSTOM_FORMAT) setFormatDialog(true)
        else updateSettings({ format })
    }, [updateSettings])

    const formatItems = useMemo(() => [
        ...DAILY_NOTE_FORMAT_PRESETS.map((format) => ({
            value: format,
            title: formatDate(format, { language: currentLanguage })
        })),
        { value: CUSTOM_FORMAT, title: t('settings.daily_note.format.custom') }
    ], [currentLanguage, t])

    const tokensAction = useMemo(() => ({
        icon: CalendarClock,
        label: t('format_tokens.button'),
        onPress: () => setTokens(true)
    }), [t])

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
        <>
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
                    fitContent
                    title={t('settings.daily_note.format.title')}
                    description={getDailyNoteTitle({ format: settings.format, language: currentLanguage })}
                    items={formatItems}
                    selectedValue={DAILY_NOTE_FORMAT_PRESETS.includes(settings.format)
                        ? settings.format
                        : CUSTOM_FORMAT}
                    trailingAction={tokensAction}
                    onSelect={onSelectFormat}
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

            {formatDialog && (
                <FormatDialog
                    validate
                    title={t('settings.daily_note.format.title')}
                    value={settings.format}
                    fallback={DEFAULT_DAILY_NOTE_SETTINGS.format}
                    help={t('settings.format.help.daily_note')}
                    onSave={onSaveFormat}
                    onDismiss={() => setFormatDialog(false)}
                />
            )}

            {tokens && <FormatTokenSheet onClose={() => setTokens(false)} />}
        </>
    )
}
