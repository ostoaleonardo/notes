import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { ListItem } from '@/ui/list-item'
import { PositionGroup } from '@/ui/position-group'
import { FormatDialog } from './format-dialog'
import { FormatTokenSheet } from '@/shared/components/format-token-sheet'

import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'
import { useRenderTemplate } from '@/shared/hooks/use-render-template'

import { CalendarClock } from '@/icons/calendar-clock'

import {
    TEMPLATE_DATE_FORMAT_HINT,
    TEMPLATE_TIME_FORMAT_HINT
} from '@/shared/constants/template-formats'

const FORMATS = {
    date: {
        setting: 'templateDateFormat',
        fallback: TEMPLATE_DATE_FORMAT_HINT,
        variable: '{{date}}',
        override: '{{date:YYYY-MM-DD}}'
    },
    time: {
        setting: 'templateTimeFormat',
        fallback: TEMPLATE_TIME_FORMAT_HINT,
        variable: '{{time}}',
        override: '{{time:HH:mm}}'
    }
}

export const TemplatesOption = () => {
    const { t } = useTranslation()
    const { settings, updateSettings } = useRepositorySettings()
    const renderTemplate = useRenderTemplate()

    const [editing, setEditing] = useState(null)
    const [tokens, setTokens] = useState(false)

    const tokensAction = useMemo(() => ({
        icon: CalendarClock,
        label: t('format_tokens.button'),
        onPress: () => setTokens(true)
    }), [t])

    const onSave = (value) => {
        updateSettings({ [FORMATS[editing].setting]: value })
        setEditing(null)
    }

    return (
        <>
            <PositionGroup>
                {Object.entries(FORMATS).map(([key, entry]) => (
                    <ListItem
                        key={key}
                        title={t(`settings.templates.${key}_format`)}
                        description={renderTemplate(entry.variable)}
                        trailingAction={tokensAction}
                        onPress={() => setEditing(key)}
                    />
                ))}
            </PositionGroup>

            {editing && (
                <FormatDialog
                    title={t(`settings.templates.${editing}_format`)}
                    value={settings[FORMATS[editing].setting]}
                    fallback={FORMATS[editing].fallback}
                    help={t(`settings.format.help.${editing}`, FORMATS[editing])}
                    onSave={onSave}
                    onDismiss={() => setEditing(null)}
                />
            )}

            {tokens && <FormatTokenSheet onClose={() => setTokens(false)} />}
        </>
    )
}
