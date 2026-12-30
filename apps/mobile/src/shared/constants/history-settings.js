import { defaultOf, valuesOf } from '@notes/shared/constants/state-schema-values'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

const fromRecovery = (read, field) => read(STATE_FILES.FILE_RECOVERY, field)

export const HISTORY_INTERVAL_MINUTES = fromRecovery(valuesOf, 'interval')
export const HISTORY_RETENTION_DAYS = fromRecovery(valuesOf, 'retention')
export const HISTORY_MAX_VERSIONS = fromRecovery(valuesOf, 'maxVersions')

export const DEFAULT_HISTORY_INTERVAL = fromRecovery(defaultOf, 'interval')
export const DEFAULT_HISTORY_RETENTION = fromRecovery(defaultOf, 'retention')
export const DEFAULT_HISTORY_MAX_VERSIONS = fromRecovery(defaultOf, 'maxVersions')

export const HISTORY_RETENTION_UNLIMITED = 0

export const MS_PER_MINUTE = 60 * 1000
export const MS_PER_DAY = 24 * 60 * 60 * 1000
