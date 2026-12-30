import { useCallback } from 'react'

import { useLanguage } from './use-language'
import { useRepositorySettings } from './use-repository-settings'
import { renderTemplate } from '@/shared/utils/render-template'

export const useRenderTemplate = () => {
    const { currentLanguage } = useLanguage()
    const { settings } = useRepositorySettings()
    const { templateDateFormat, templateTimeFormat } = settings

    return useCallback((content, title) => renderTemplate(content, {
        title,
        language: currentLanguage,
        dateFormat: templateDateFormat,
        timeFormat: templateTimeFormat
    }), [currentLanguage, templateDateFormat, templateTimeFormat])
}
