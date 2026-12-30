import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'

import { SearchListSection } from './search-list-section'

import { Close } from '@/icons/close'
import { History } from '@/icons/history'

const getTerm = (term) => term

export const RecentSearches = ({ recent, onSelect, onDelete }) => {
    const { t } = useTranslation()

    const getTrailingAction = useCallback((term) => ({
        icon: Close,
        label: t('button.delete'),
        onPress: () => onDelete(term)
    }), [t, onDelete])

    return (
        <SearchListSection
            title={t('search.recent')}
            items={recent}
            keyExtractor={getTerm}
            icon={History}
            getLabel={getTerm}
            onSelect={onSelect}
            getTrailingAction={getTrailingAction}
        />
    )
}
