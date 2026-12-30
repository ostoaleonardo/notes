import { memo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { StyleSheet, View } from 'react-native'

import { SearchResultRow } from './search-result-row'
import { GroupedList, GroupSeparator } from '@/ui/grouped-list'
import { ListEmptyLabel } from '@/ui/list-empty-label'
import { BOTTOM_GAP, SPACING } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

const getNotePath = (note) => note.path

export const SearchResults = memo(({
    results,
    nameByPath,
    highlights,
    snippetLimit,
    onOpenResult,
    onLoadMore,
    loading
}) => {
    const { t } = useTranslation()

    const onPress = useCallback((entity) => onOpenResult(entity.id), [onOpenResult])

    const renderItem = useCallback(({ item }) => (
        <SearchResultRow
            note={item}
            title={item.title || t('notes.untitled')}
            caption={nameByPath.get(item.folderPath)}
            highlights={highlights}
            snippetLimit={snippetLimit}
            onPress={onPress}
        />
    ), [t, nameByPath, highlights, snippetLimit, onPress])

    return (
        <View
            style={styles.container}
            testID={TEST_IDS.SEARCH_RESULTS}
        >
            <GroupedList
                style={styles.container}
                data={results}
                keyExtractor={getNotePath}
                ItemSeparatorComponent={GroupSeparator}
                ListEmptyComponent={<ListEmptyLabel label={loading ? '' : t('search.empty')} />}
                showsVerticalScrollIndicator={false}
                removeClippedSubviews={false}
                keyboardShouldPersistTaps='handled'
                contentContainerStyle={[styles.list, { paddingBottom: BOTTOM_GAP }]}
                renderItem={renderItem}
                onEndReached={onLoadMore}
            />
        </View>
    )
})

const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: '100%'
    },
    list: {
        flexGrow: 1,
        paddingHorizontal: SPACING.lg
    }
})
