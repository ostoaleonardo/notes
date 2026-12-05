import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import {
    collapsedKeysFromPaths,
    collapsedPathsFromKeys,
    isSameDrawer,
    parseDrawer,
    serializeDrawer
} from '@/shared/utils/drawer-state'
import { rewriteDrawer } from '@/shared/utils/rewrite-paths'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const DrawerStateContext = createContext()

const FALLBACK = {}

export const DrawerStateProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.DRAWER,
        fallback: FALLBACK,
        parse: parseDrawer,
        serialize: serializeDrawer,
        isSame: isSameDrawer,
        readError: LOG_MESSAGES.ERROR_READING_DRAWER,
        saveError: LOG_MESSAGES.ERROR_SAVING_DRAWER
    })

    const collapsedFolders = useMemo(
        () => collapsedKeysFromPaths(model.collapsed),
        [model.collapsed]
    )

    const setSort = useCallback((sort) => update((current) => ({ ...current, sort })), [update])
    const setView = useCallback((view) => update((current) => ({ ...current, view })), [update])
    const setTagSort = useCallback((tagSort) => {
        update((current) => ({ ...current, tagSort }))
    }, [update])

    const setCollapsedFolders = useCallback((keys) => {
        update((current) => ({ ...current, collapsed: collapsedPathsFromKeys(keys) }))
    }, [update])

    const renamePaths = useCallback((from, to) => {
        update((current) => rewriteDrawer(current, from, to))
    }, [update])

    const value = useMemo(() => ({
        sort: model.sort,
        view: model.view,
        tagSort: model.tagSort,
        collapsedFolders,
        setSort,
        setView,
        setTagSort,
        setCollapsedFolders,
        renamePaths
    }), [
        model.sort,
        model.view,
        model.tagSort,
        collapsedFolders,
        setSort,
        setView,
        setTagSort,
        setCollapsedFolders,
        renamePaths
    ])

    return (
        <DrawerStateContext.Provider value={value}>
            {children}
        </DrawerStateContext.Provider>
    )
}
