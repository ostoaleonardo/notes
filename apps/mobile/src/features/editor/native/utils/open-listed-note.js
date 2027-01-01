import { noteBodies, NoteUnreadableError } from '@/shared/utils/note-body'

import { NOTE_READ_PROBLEMS } from '@/shared/constants/note-body'

export const createListedNoteOpener = ({ openBody }) => async (findNote, path) => {
    const stored = await findNote(path)
    if (!stored) throw new NoteUnreadableError(path, NOTE_READ_PROBLEMS.UNREADABLE)

    return { stored, body: await openBody(stored) }
}

export const openListedNote = createListedNoteOpener({ openBody: noteBodies.open })
