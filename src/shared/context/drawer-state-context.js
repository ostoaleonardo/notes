import { createContext, useCallback, useMemo } from 'react'

import { useRepositoryStateFile } from '@/shared/hooks/use-repository-state-file'
import { collapsedKeysFromPaths, collapsedPathsFromKeys } from '@/shared/utils/drawer-state'
import { applyStateAction, stateCodec } from '@/shared/utils/state-document'

import { LOG_MESSAGES } from '@/shared/constants/log-messages'
import { STATE_ACTIONS } from '@/shared/constants/state-actions'
import { STATE_FILES } from '@/shared/constants/repository-state'

export const DrawerStateContext = createContext()

const FALLBACK = {}
const CODEC = stateCodec(STATE_FILES.DRAWER)

export const DrawerStateProvider = ({ children }) => {
    const { model, update } = useRepositoryStateFile({
        file: STATE_FILES.DRAWER,
        fallback: FALLBACK,
        ...CODEC,
        readError: LOG_MESSAGES.ERROR_READING_DRAWER,
        saveError: LOG_MESSAGES.ERROR_SAVING_DRAWER
    })

    const collapsedFolders = useMemo(
        () => collapsedKeysFromPaths(model.collapsed),
        [model.collapsed]
    )

    const dispatch = useCallback((action) => {
        update((current) => applyStateAction(STATE_FILES.DRAWER, current, action))
    }, [update])

    const setSort = useCallback((sort) => {
        dispatch({ type: STATE_ACTIONS.SET, sort })
    }, [dispatch])

    const setView = useCallback((view) => {
        dispatch({ type: STATE_ACTIONS.SET, view })
    }, [dispatch])

    const setTagSort = useCallback((tagSort) => {
        dispatch({ type: STATE_ACTIONS.SET, tagSort })
    }, [dispatch])

    const setCollapsedFolders = useCallback((keys) => {
        dispatch({ type: STATE_ACTIONS.SET_COLLAPSED, paths: collapsedPathsFromKeys(keys) })
    }, [dispatch])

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
