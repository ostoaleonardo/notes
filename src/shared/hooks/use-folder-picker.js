import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { repositoryEngine } from '@/shared/utils/repository-engine'
import { registerFolderPicker } from '@/shared/utils/folder-picker'
import { childPath, parentPath } from '@/shared/utils/folder-picker-path'
import { sanitizeFilename } from '@/shared/utils/note-filename'
import { logError } from '@/shared/utils/log-error'
import { LOG_MESSAGES } from '@/shared/constants/log-messages'

export function useFolderPicker() {
    const resolver = useRef(null)
    const [visible, setVisible] = useState(false)
    const [roots, setRoots] = useState([])
    const [current, setCurrent] = useState(null)
    const [folders, setFolders] = useState([])
    const [version, setVersion] = useState(0)

    const rootPaths = useMemo(() => roots.map((root) => root.path), [roots])

    useEffect(() => {
        registerFolderPicker((resolve) => {
            resolver.current = resolve
            setRoots(repositoryEngine.storageRoots())
            setCurrent(null)
            setVisible(true)
        })

        return () => registerFolderPicker(null)
    }, [])

    useEffect(() => {
        if (!visible || current === null) return

        let active = true

        repositoryEngine.listDirectories(current)
            .catch((error) => {
                logError(LOG_MESSAGES.ERROR_LISTING_DIRECTORIES, error)
                return []
            })
            .then((names) => {
                if (active) setFolders(names)
            })

        return () => {
            active = false
        }
    }, [visible, current, version])

    const close = useCallback((result) => {
        resolver.current?.(result)
        resolver.current = null
        setVisible(false)
    }, [])

    const onUp = useCallback(() => {
        if (current === null) close(null)
        else setCurrent(parentPath(current, rootPaths))
    }, [current, rootPaths, close])

    const onOpen = useCallback((path) => setCurrent(path), [])

    const onOpenFolder = useCallback((name) => setCurrent(childPath(current, name)), [current])

    const onSelect = useCallback(() => close(current), [current, close])

    const onCreate = useCallback((name) => {
        const folderName = sanitizeFilename(name, '')

        if (!folderName) return false

        repositoryEngine.createDirectory(childPath(current, folderName))
        setVersion((value) => value + 1)
    }, [current])

    return {
        visible,
        roots,
        current,
        folders: current === null ? [] : folders,
        onUp,
        onOpen,
        onOpenFolder,
        onSelect,
        onCreate
    }
}
