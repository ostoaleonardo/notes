import { repositoryEngine } from '@/shared/utils/repository-engine'
import { getDateNames } from '@/shared/utils/date-names'
import { momentParts } from '@/shared/utils/moment-parts'

export const renderTemplate = (content, {
    title,
    language,
    dateFormat,
    timeFormat,
    now = new Date()
} = {}) => repositoryEngine.renderTemplate(
    content,
    title || '',
    momentParts(now),
    getDateNames(language),
    dateFormat || '',
    timeFormat || ''
)
