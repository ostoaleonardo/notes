import { applyRewrittenNotes } from '../apply-rewritten-notes'

describe('rewritten notes', () => {
    test('take the new body and date and leave the rest as they were', () => {
        const other = { path: 'b.md', updatedAt: 1 }
        const saved = new Map([['a.md', { text: '---\ntag: a\n---\nnew', updatedAt: 2 }]])

        const [changed, same] = applyRewrittenNotes([{ path: 'a.md', updatedAt: 1 }, other], saved)

        expect(changed).toEqual({ path: 'a.md', note: 'new', updatedAt: 2 })
        expect(same).toBe(other)
    })
})
