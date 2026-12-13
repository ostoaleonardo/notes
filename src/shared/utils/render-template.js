import { repositoryEngine } from '@/shared/utils/repository-engine'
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
    language || '',
    dateFormat || '',
    timeFormat || ''
)
