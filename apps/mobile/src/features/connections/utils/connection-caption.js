import { CAPTION_KINDS } from '@/shared/constants/connections'

export const describeEntity = (entity, t) => {
    switch (entity.captionKind) {
        case CAPTION_KINDS.TEXT:
            return entity.caption
        case CAPTION_KINDS.MISSING:
            return t('connections.not_found')
        case CAPTION_KINDS.NOTES:
            return t('count.notes', { count: entity.count })
        default:
            return ''
    }
}
