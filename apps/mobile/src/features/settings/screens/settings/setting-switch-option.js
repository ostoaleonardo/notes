import { useTranslation } from 'react-i18next'

import { ListItem } from '@/ui/list-item'
import { Switch } from '@/ui/button/switch'

import { useSetting } from '@/shared/hooks/use-setting'

export const SettingSwitchOption = ({ settingKey, translationKey }) => {
    const { t } = useTranslation()
    const [enabled, setEnabled] = useSetting(settingKey)

    const title = t(`${translationKey}.title`)

    return (
        <ListItem
            title={title}
            trailingContent={(
                <Switch
                    value={enabled}
                    onValueChange={setEnabled}
                    accessibilityLabel={title}
                />
            )}
        />
    )
}
