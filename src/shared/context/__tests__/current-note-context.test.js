import { useContext } from 'react'
import { renderHook } from '@testing-library/react-native'

import { CurrentNoteContext, CurrentNoteProvider } from '../current-note-context'
import { RecentNotesContext } from '../recent-notes-context'
import { getCurrentNoteId } from '@/shared/utils/current-note-store'

const wrapperFor = (activeId) => ({ children }) => (
    <RecentNotesContext.Provider value={{ activeId }}>
        <CurrentNoteProvider>
            {children}
        </CurrentNoteProvider>
    </RecentNotesContext.Provider>
)

const setup = (activeId) => renderHook(() => useContext(CurrentNoteContext), {
    wrapper: wrapperFor(activeId)
})

describe('current note context', () => {
    test('exposes the active note of the recent notes state', async () => {
        const { result } = await setup('repo::Note.md')

        expect(result.current.currentId).toBe('repo::Note.md')
    })

    test('has no current note when none is active', async () => {
        const { result } = await setup('')

        expect(result.current.currentId).toBe('')
    })

    test('keeps the current note store in sync', async () => {
        await setup('repo::Note.md')

        expect(getCurrentNoteId()).toBe('repo::Note.md')
    })
})
