import { renderHook } from '@testing-library/react-native'

import { useTitleField } from '../use-title-field'
import { countWords } from '../../utils/word-count'
import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'

jest.mock('react-i18next', () => ({
    useTranslation: () => ({ t: (key, options) => (options ? `${key}:${options.count}` : key) })
}))

jest.mock('@/shared/hooks/use-language', () => ({
    useLanguage: () => ({ currentLanguage: 'en' })
}))

jest.mock('../use-note-modified-at', () => ({
    useNoteModifiedAt: () => 0
}))

jest.mock('../../utils/word-count', () => ({
    countWords: jest.fn(() => ({ words: 2, characters: 11 }))
}))

const render = (props) => renderHook((current) => useTitleField(current), { initialProps: props })

describe('counting the words of the note title field', () => {
    beforeEach(() => {
        countWords.mockClear()
    })

    test('does not count the words while the note is being read', async () => {
        await render({ id: 'a', title: 'T', note: 'hello world', mode: EDITOR_MODES.READ })

        expect(countWords).not.toHaveBeenCalled()
    })

    test('counts the words when the note is being edited', async () => {
        const { result } = await render({ id: 'a', title: 'T', note: 'hello world', mode: EDITOR_MODES.LIVE })

        expect(countWords).toHaveBeenCalledWith('hello world')
        expect(result.current.metaLines).toEqual([['count.words:2', 'count.characters:11']])
    })

    test('counts again only when the note changes', async () => {
        const { rerender } = await render({ id: 'a', title: 'T', note: 'one', mode: EDITOR_MODES.LIVE })

        await rerender({ id: 'a', title: 'Other', note: 'one', mode: EDITOR_MODES.LIVE })
        await rerender({ id: 'a', title: 'Other', note: 'two', mode: EDITOR_MODES.LIVE })

        expect(countWords).toHaveBeenCalledTimes(2)
    })
})
