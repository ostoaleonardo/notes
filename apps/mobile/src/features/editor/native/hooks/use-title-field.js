import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useLanguage } from '@/shared/hooks/use-language'
import { useNoteModifiedAt } from './use-note-modified-at'
import { buildNoteMetaLines } from '@/features/editor/native/utils/note-meta-label'
import { countWords } from '@/features/editor/native/utils/word-count'

import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'
import { NO_WORD_COUNT } from '../constants/word-count'

export function useTitleField({ id, title, note, mode }) {
    const { t } = useTranslation()
    const { currentLanguage } = useLanguage()
    const modifiedAt = useNoteModifiedAt(id)
    const showDate = mode === EDITOR_MODES.READ
    const { words, characters } = useMemo(
        () => (showDate ? NO_WORD_COUNT : countWords(note)),
        [showDate, note]
    )

    const metaLines = useMemo(() => (
        buildNoteMetaLines({
            showDate,
            language: currentLanguage,
            timestamp: modifiedAt,
            dateLabel: t('date.updated'),
            words,
            characters,
            wordsLabel: t('count.words', { count: words }),
            charactersLabel: t('count.characters', { count: characters })
        })
    ), [t, showDate, words, modifiedAt, characters, currentLanguage])

    return useMemo(() => ({
        title,
        titlePlaceholder: t('placeholder.title'),
        metaLines
    }), [title, t, metaLines])
}
