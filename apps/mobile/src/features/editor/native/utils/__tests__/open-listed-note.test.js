import { createListedNoteOpener } from '../open-listed-note'
import { NoteUnreadableError } from '@/shared/utils/note-body'

jest.mock('@notes/repository-engine', () => ({
    __esModule: true,
    default: {}
}))

const open = createListedNoteOpener({ openBody: async () => 'text' })

describe('opening a note by its path', () => {
    test('returns the note with its body', async () => {
        const stored = { path: 'Day.md' }

        await expect(open(async () => stored, stored.path)).resolves.toEqual({
            stored,
            body: 'text'
        })
    })

    test('fails as unreadable when there is no such note', async () => {
        await expect(open(async () => undefined, 'Gone.md')).rejects.toThrow(NoteUnreadableError)
    })
})
