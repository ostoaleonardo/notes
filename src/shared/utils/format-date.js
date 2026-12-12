import { repositoryEngine } from '@/shared/utils/repository-engine'
import { getDateNames } from '@/shared/utils/date-names'
import { momentParts } from '@/shared/utils/moment-parts'

export const formatDate = (pattern, { language, fallback, now = new Date() }) => (
    repositoryEngine.formatDate(
        momentParts(now),
        getDateNames(language),
        pattern || '',
        fallback
    )
)

export const checkTitleFormat = (pattern) => repositoryEngine.checkTitleFormat(pattern || '')
