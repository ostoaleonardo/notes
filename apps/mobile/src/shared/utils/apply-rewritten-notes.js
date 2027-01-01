import { splitBody } from '@notes/shared/utils/note-body-of'

export const toRewritten = (note, { text, updatedAt }) => ({ ...note, note: splitBody(text), updatedAt })

export const applyRewrittenNotes = (notes, saved) => (
    notes.map((note) => (saved.has(note.path) ? toRewritten(note, saved.get(note.path)) : note))
)
