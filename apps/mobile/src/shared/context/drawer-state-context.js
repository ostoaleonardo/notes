import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { collapsedKeysFromPaths, collapsedPathsFromKeys } from '@/shared/utils/drawer-state'

import { LOG_MESSAGES } from '@notes/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@notes/shared/constants/repository-state'

export const DrawerStateContext = createContext()

export const DrawerStateProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.DRAWER,
        readError: LOG_MESSAGES.ERROR_READING_DRAWER,
        saveError: LOG_MESSAGES.ERROR_SAVING_DRAWER
    })

    const collapsedFolders = useMemo(
        () => collapsedKeysFromPaths(model.collapsed),
        [model.collapsed]
    )

    const setSort = useCallback((sort) => {
        update({ type: STATE_ACTIONS.SET, sort })
    }, [update])

    const setView = useCallback((view) => {
        update({ type: STATE_ACTIONS.SET, view })
    }, [update])

    const setTagSort = useCallback((tagSort) => {
        update({ type: STATE_ACTIONS.SET, tagSort })
    }, [update])

    const setCollapsedFolders = useCallback((keys) => {
        update({ type: STATE_ACTIONS.SET_COLLAPSED, paths: collapsedPathsFromKeys(keys) })
    }, [update])

    const value = useMemo(() => ({
        sort: model.sort,
        view: model.view,
        tagSort: model.tagSort,
        collapsedFolders,
        setSort,
        setView,
        setTagSort,
        setCollapsedFolders
    }), [
        model.sort,
        model.view,
        model.tagSort,
        collapsedFolders,
        setSort,
        setView,
        setTagSort,
        setCollapsedFolders
    ])

    return (
        <DrawerStateContext.Provider value={value}>
            {children}
        </DrawerStateContext.Provider>
    )
}
