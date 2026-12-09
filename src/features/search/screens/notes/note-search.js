import { useCallback, useDeferredValue, useMemo, useState } from 'react'
import { Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { SearchFilterPanel } from './search-filter-panel'
import { SearchChips } from './search-chips'
import { SearchOptions } from './search-options'
import { SearchResults } from './search-results'
import { SearchResultsToolbar } from './search-results-toolbar'
import { RecentSearches } from './recent-searches'
import { SavedSearches } from './saved-searches'
import { SearchBar } from '@/shared/components/input/search-bar'

import { useNotes } from '@/shared/hooks/use-notes'
import { useFolders } from '@/shared/hooks/use-folders'
import { useDebouncedValue } from '@/features/search/hooks/use-debounced-value'
import { useIndicatorFlag } from '@/features/search/hooks/use-indicator-flag'
import { useSearchResults } from '@/features/search/hooks/use-search-results'
import { useSearches } from '@/features/search/hooks/use-searches'
import { useUtils } from '@/shared/hooks/use-utils'
import { collectHighlights } from '@/features/search/utils/search-context'
import { getQueryChips } from '@/shared/utils/search-query'
import { buildTagTree } from '@/shared/utils/drawer-tags'
import { isEmptySearch, parseSearchQuery } from '@/shared/utils/search-parser'
import { getEditorPath } from '@/shared/utils/editor-path'
import { pushOnce } from '@/shared/utils/navigation'

import { SEARCH_DEBOUNCE_MS, SEARCH_PROGRESS_DELAY_MS, SEARCH_PROGRESS_MIN_MS } from '@/shared/constants/debounce'
import { SNIPPET_EXTENDED_LIMIT, SNIPPET_LIMIT } from '@/shared/constants/search-query'
import { SPACING } from '@/shared/constants/theme'
import { TEST_IDS } from '@/shared/constants/test-ids'

const isBlankQuery = (value) => value.trim() === ''
const NO_RESULTS = []

export const NoteSearch = ({ onClose, initialQuery = '' }) => {
    const { t } = useTranslation()
    const { pinned } = useUtils()
    const { notes } = useNotes()
    const {
        saved,
        recent,
        sort,
        matchCase,
        moreContext,
        setSort,
        setMatchCase,
        setMoreContext,
        toggleSaved,
        removeSaved,
        registerRecent,
        removeRecent
    } = useSearches()
    const { folders, activeRepository } = useFolders()

    const [query, setQuery] = useState(initialQuery)
    const [panelOpen, setPanelOpen] = useState(false)

    const tagTree = useMemo(() => buildTagTree(notes), [notes])

    const trimmedQuery = query.trim()

    const nameByPath = useMemo(() => (
        new Map(folders.map((folder) => [folder.path, folder.name]))
    ), [folders])

    const ast = useMemo(() => parseSearchQuery(query), [query])
    const chips = useMemo(() => getQueryChips(ast), [ast])

    const debouncedQuery = useDebouncedValue(query, SEARCH_DEBOUNCE_MS, isBlankQuery)
    const deferredQuery = useDeferredValue(debouncedQuery)
    const deferredAst = useMemo(() => parseSearchQuery(deferredQuery), [deferredQuery])
    const hasResultsQuery = !isEmptySearch(deferredAst)

    const { results, count, scanning, progress, loading, loadMore } = useSearchResults({
        enabled: hasResultsQuery,
        repository: activeRepository,
        ast: deferredAst,
        notes,
        pinned,
        matchCase,
        sort
    })

    const typing = !isBlankQuery(query) && query !== deferredQuery
    const pending = typing || loading
    const visibleResults = pending ? NO_RESULTS : results

    const showProgress = useIndicatorFlag(
        loading || scanning,
        SEARCH_PROGRESS_DELAY_MS,
        SEARCH_PROGRESS_MIN_MS
    )
    const highlights = useMemo(
        () => collectHighlights(deferredAst, matchCase),
        [deferredAst, matchCase]
    )

    const onTogglePanel = useCallback(() => setPanelOpen((open) => !open), [])
    const isSaved = saved.some((entry) => entry.query === trimmedQuery)

    const onOpenResult = useCallback((id) => {
        registerRecent(trimmedQuery)
        onClose()
        pushOnce(getEditorPath(id))
    }, [registerRecent, trimmedQuery, onClose])

    const onToggleSaveSearch = useCallback(() => {
        toggleSaved(trimmedQuery, matchCase)
    }, [toggleSaved, trimmedQuery, matchCase])

    const onToggleMatchCase = useCallback(() => setMatchCase(!matchCase), [setMatchCase, matchCase])

    const onToggleMoreContext = useCallback(() => {
        setMoreContext(!moreContext)
    }, [setMoreContext, moreContext])

    const onSelectSaved = useCallback((entry) => {
        setQuery(entry.query)
        setMatchCase(entry.matchCase)
    }, [setMatchCase])

    return (
        <Pressable
            accessible={false}
            style={styles.container}
            onPress={Keyboard.dismiss}
        >
            <View style={styles.header}>
                <View style={styles.field}>
                    <SearchBar
                        value={query}
                        onChangeText={setQuery}
                        label={t('drawer.search')}
                        testID={TEST_IDS.SEARCH_INPUT}
                    />
                </View>

                <SearchOptions
                    matchCase={matchCase}
                    panelOpen={panelOpen}
                    onToggleMatchCase={onToggleMatchCase}
                    onTogglePanel={onTogglePanel}
                />
            </View>

            <View style={styles.container}>
                {panelOpen && (
                    <SearchFilterPanel
                        ast={ast}
                        tagTree={tagTree}
                        query={query}
                        setQuery={setQuery}
                    />
                )}

                <SearchChips
                    chips={chips}
                    query={query}
                    setQuery={setQuery}
                />

                {panelOpen ? null : hasResultsQuery ? (
                    <>
                        <SearchResultsToolbar
                            count={pending ? 0 : count}
                            progress={progress}
                            showProgress={showProgress}
                            sort={sort}
                            moreContext={moreContext}
                            isSaved={isSaved}
                            canSave={!!trimmedQuery}
                            onToggleSave={onToggleSaveSearch}
                            onChangeSort={setSort}
                            onToggleMoreContext={onToggleMoreContext}
                        />
                        <SearchResults
                            results={visibleResults}
                            nameByPath={nameByPath}
                            highlights={highlights}
                            snippetLimit={moreContext ? SNIPPET_EXTENDED_LIMIT : SNIPPET_LIMIT}
                            onOpenResult={onOpenResult}
                            onLoadMore={loadMore}
                            loading={pending}
                        />
                    </>
                ) : (
                    <View
                        testID={TEST_IDS.SEARCH_SUGGESTIONS}
                        style={styles.container}
                    >
                        <SavedSearches
                            saved={saved}
                            onSelect={onSelectSaved}
                            onDelete={removeSaved}
                        />
                        <RecentSearches
                            recent={recent}
                            onDelete={removeRecent}
                            onSelect={setQuery}
                        />
                    </View>
                )}
            </View>
        </Pressable>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        gap: SPACING.xl
    },
    header: {
        flexDirection: 'row'
    },
    field: {
        flex: 1,
        marginLeft: SPACING.lg,
        marginRight: SPACING.sm
    }
})
