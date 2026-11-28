import { useTranslation } from 'react-i18next'

import { ListItem } from '@/ui/list-item'

import { useDirectAccess } from '@/shared/hooks/use-direct-access'

import { OpenInNew } from '@/icons/open-in-new'

export const DirectAccessOption = () => {
    const { t } = useTranslation()
    const { granted, request } = useDirectAccess()

    return (
        <ListItem
            title={t('settings.permissions.direct_access.title')}
            description={
                t(granted
                    ? 'settings.permissions.direct_access.granted'
                    : 'settings.permissions.direct_access.denied')
            }
            trailingIcon={OpenInNew}
            onPress={request}
        />
    )
}
