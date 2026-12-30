import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { BackHandler } from 'react-native'
import { SlideInLeft, SlideInRight } from 'react-native-reanimated'

import { useCurrentNote } from '@/shared/hooks/use-current-note'
import { useFolders } from '@/shared/hooks/use-folders'
import { useNotes } from '@/shared/hooks/use-notes'
import { useUtils } from '@/shared/hooks/use-utils'
import { buildLevelRows, buildFolderTree, resolveLevel } from '@/features/drawer/utils/drawer-tree'
import { pushToMap } from '@notes/shared/utils/push-to-map'

import { DRAWER_ITEM_TYPES, LEVEL_DIRECTIONS } from '@/shared/constants/drawer-views'
import { ANIMATION_DURATION } from '@notes/shared/constants/theme'

const ENTERINGS = {
    [LEVEL_DIRECTIONS.FORWARD]: SlideInRight.duration(ANIMATION_DURATION),
    [LEVEL_DIRECTIONS.BACK]: SlideInLeft.duration(ANIMATION_DURATION)
}

export const useDrawerLevel = ({ sort, drawerOpen }) => {
    const { notes } = useNotes()
    const { currentId } = useCurrentNote()
    const { folders } = useFolders()
    const { drawerFolderPath, setDrawerFolderPath } = useUtils()

    const [direction, setDirection] = useState(null)
    const listRef = useRef(null)

    const notesByFolder = useMemo(() => {
        const map = new Map()
        notes.forEach((note) => pushToMap(map, note.folderPath, note))
        return map
    }, [notes])

    const tree = useMemo(
        () => buildFolderTree(folders, notesByFolder, sort),
        [folders, notesByFolder, sort]
    )

    const level = useMemo(() => resolveLevel(tree, drawerFolderPath), [tree, drawerFolderPath])
    const rows = useMemo(() => (level ? buildLevelRows(level) : []), [level])
    const hasFolders = useMemo(() => rows.some((row) => row.type === DRAWER_ITEM_TYPES.REPOSITORY), [rows])

    const folderPath = level?.folder.path
    const parentPath = level?.folder.parentPath ?? null
    const isRoot = parentPath === null

    const goToFolder = useCallback((path, next) => {
        setDirection(next)
        setDrawerFolderPath(path)
    }, [setDrawerFolderPath])

    const onEnterFolder = useCallback((path) => {
        goToFolder(path, LEVEL_DIRECTIONS.FORWARD)
    }, [goToFolder])

    const onUpLevel = useCallback(() => {
        goToFolder(parentPath, LEVEL_DIRECTIONS.BACK)
    }, [goToFolder, parentPath])

    useEffect(() => {
        if (drawerOpen) listRef.current?.scrollToOffset({ offset: 0, animated: false })
    }, [drawerOpen])

    const revealCurrentNote = useEffectEvent(() => {
        const note = notes.find((item) => item.path === currentId)
        if (note) goToFolder(note.folderPath, LEVEL_DIRECTIONS.FORWARD)
    })

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- the drawer folder lives in UtilsProvider
        revealCurrentNote()
    }, [currentId])

    useEffect(() => {
        if (!drawerOpen || isRoot) return undefined

        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            onUpLevel()
            return true
        })

        return () => subscription.remove()
    }, [drawerOpen, isRoot, onUpLevel])

    return {
        rows,
        hasFolders,
        folderPath,
        isRoot,
        listRef,
        entering: ENTERINGS[direction],
        onEnterFolder,
        onUpLevel
    }
}
