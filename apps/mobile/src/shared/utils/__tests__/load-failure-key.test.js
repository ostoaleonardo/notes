import { NoteUnreadableError } from '../note-body'
import { loadFailureKey } from '../load-failure-key'

jest.mock('@notes/repository-engine', () => ({ __esModule: true, default: {} }))

describe('message for a note that could not be opened', () => {
    test('says the note is too large', () => {
        expect(loadFailureKey(new NoteUnreadableError('a.md', 'too_large'))).toBe('notes.too_large')
    })

    test('says the note is not utf-8 text', () => {
        expect(loadFailureKey(new NoteUnreadableError('a.md', 'not_utf8'))).toBe('notes.not_utf8')
    })

    test('falls back to the generic message for an unknown cause', () => {
        expect(loadFailureKey(new NoteUnreadableError('a.md', 'unreadable'))).toBe('notes.load_failed')
    })

    test('falls back to the generic message for any other error', () => {
        expect(loadFailureKey(new Error('boom'))).toBe('notes.load_failed')
    })
})
