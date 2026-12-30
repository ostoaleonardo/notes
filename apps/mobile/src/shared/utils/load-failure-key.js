import { NoteUnreadableError } from '@/shared/utils/note-body'

import { NOTE_READ_PROBLEMS } from '@/shared/constants/note-body'

const LOAD_FAILURE_KEYS = {
    [NOTE_READ_PROBLEMS.TOO_LARGE]: 'notes.too_large',
    [NOTE_READ_PROBLEMS.NOT_UTF8]: 'notes.not_utf8'
}

export const loadFailureKey = (error) => (
    (error instanceof NoteUnreadableError && LOAD_FAILURE_KEYS[error.problem]) || 'notes.load_failed'
)
