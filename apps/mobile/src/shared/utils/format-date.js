import { repositoryEngine } from '@/shared/utils/repository-engine'
import { momentParts } from '@/shared/utils/moment-parts'

export const formatDate = (pattern, { language, fallback = '', now = new Date() }) => (
    repositoryEngine.formatDate(
        momentParts(now),
        language || '',
        pattern || '',
        fallback
    )
)

export const checkTitleFormat = (pattern, language) => (
    repositoryEngine.checkTitleFormat(pattern || '', language || '')
)
