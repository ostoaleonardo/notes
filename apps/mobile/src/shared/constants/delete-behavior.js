import { STATE_FILES } from '@/shared/constants/repository-state'
import { defaultOf } from '@/shared/constants/state-schema-values'

export const DELETE_BEHAVIORS = {
    REPOSITORY_TRASH: 'repository-trash',
    PERMANENT: 'permanent'
}

export const DEFAULT_DELETE_BEHAVIOR = defaultOf(
    STATE_FILES.REPOSITORY,
    'deleteBehavior'
)
