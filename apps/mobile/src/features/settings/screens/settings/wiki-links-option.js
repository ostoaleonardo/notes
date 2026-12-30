import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { ListItem } from '@/ui/list-item'
import { PositionGroup } from '@/ui/position-group'
import { Switch } from '@/ui/button/switch'

import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'

export const WikiLinksOption = () => {
    const { t } = useTranslation()
    const { settings, updateSettings } = useRepositorySettings()

    const onToggleAutoUpdate = useCallback((value) => {
        updateSettings({ alwaysUpdateLinks: value })
    }, [updateSettings])

    const onToggleFormat = useCallback((value) => {
        updateSettings({ useMarkdownLinks: !value })
    }, [updateSettings])

    return (
        <PositionGroup>
            <ListItem
                title={t('settings.links.wikilinks.title')}
                description={t('settings.links.wikilinks.description')}
                trailingContent={(
                    <Switch
                        value={!settings.useMarkdownLinks}
                        onValueChange={onToggleFormat}
                        accessibilityLabel={t('settings.links.wikilinks.title')}
                    />
                )}
            />
            <ListItem
                title={t('settings.links.auto_update.title')}
                description={t('settings.links.auto_update.description')}
                trailingContent={(
                    <Switch
                        value={settings.alwaysUpdateLinks}
                        onValueChange={onToggleAutoUpdate}
                        accessibilityLabel={t('settings.links.auto_update.title')}
                    />
                )}
            />
        </PositionGroup>
    )
}
