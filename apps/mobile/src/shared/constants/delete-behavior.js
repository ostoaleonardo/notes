import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const DELETE_BEHAVIORS = {
    REPOSITORY_TRASH: 'repository-trash',
    PERMANENT: 'permanent'
}

export const DEFAULT_DELETE_BEHAVIOR = defaultOf(
    STATE_FILES.REPOSITORY,
    'deleteBehavior'
)
