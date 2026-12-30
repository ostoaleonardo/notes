import { defaultOf } from '@notes/shared/constants/state-schema-values'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

const fromDailyNotes = (field) => defaultOf(STATE_FILES.DAILY_NOTES, field)

export const DEFAULT_DAILY_NOTE_SETTINGS = {
    folderPath: fromDailyNotes('folder'),
    format: fromDailyNotes('format'),
    template: fromDailyNotes('template')
}
