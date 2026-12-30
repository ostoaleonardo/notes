import { memo, useCallback, useMemo } from 'react'
import { StyleSheet, View } from 'react-native'

import { SearchSnippet } from './search-snippet'
import { ListItem } from '@/ui/list-item'
import { useTheme } from '@/ui/hooks/use-theme'
import { useNoteBodies } from '@/shared/hooks/use-note-bodies'

import { getSnippets } from '@/features/search/utils/search-context'
import { getSearchText } from '@/features/search/utils/search-text'
import { makeEntity } from '@/shared/utils/connection-entity'

import { CONNECTION_TYPES } from '@/shared/constants/connections'
import { SPACING } from '@notes/shared/constants/theme'
import { TINT } from '@notes/shared/tokens/transparent'

export const SearchResultRow = memo(({
    note,
    caption,
    highlights,
    snippetLimit,
    title,
    onPress
}) => {
    const { colors } = useTheme()

    const entity = useMemo(() => makeEntity(CONNECTION_TYPES.NOTE, note.path), [note.path])
    const bodyNotes = useMemo(() => [note], [note])
    const bodies = useNoteBodies(bodyNotes)
    const snippets = useMemo(
        () => getSnippets(getSearchText(note, bodies), highlights, snippetLimit),
        [note, bodies, highlights, snippetLimit]
    )

    const handlePress = useCallback(() => onPress(entity), [onPress, entity])

    return (
        <ListItem
            title={title}
            description={caption}
            background={colors.surfaceVariant}
            onPress={handlePress}
        >
            {snippets.length > 0 ? (
                <View style={styles.snippets}>
                    {snippets.map((snippet) => (
                        <SearchSnippet
                            key={snippet.text}
                            snippet={snippet}
                            color={colors.accentText}
                            background={colors.accentText + TINT.fill}
                        />
                    ))}
                </View>
            ) : undefined}
        </ListItem>
    )
})

const styles = StyleSheet.create({
    snippets: {
        gap: SPACING.xxs
    }
})
