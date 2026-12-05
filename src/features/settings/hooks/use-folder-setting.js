import { useCallback, useState } from 'react'

import { useFolders } from '@/shared/hooks/use-folders'
import { useStorage } from '@/shared/hooks/use-storage'
import { useStorageEffect } from '@/shared/hooks/use-storage-effect'
import { useFolderOptions } from './use-folder-options'
import { scopedStorageKey } from '@/shared/utils/scoped-storage-key'

export function useFolderSetting(storageKey, rootLabel) {
    const { setItem } = useStorage()
    const { activeFolder } = useFolders()

    const scopedKey = activeFolder ? scopedStorageKey(storageKey, activeFolder.id) : null

    const [stored, setStored] = useState({ key: null, id: '' })
    const folderId = stored.key === scopedKey ? stored.id : ''

    useStorageEffect(scopedKey, (value) => {
        if (value) setStored({ key: scopedKey, id: value })
    })

    const onSelect = useCallback((id) => {
        setStored({ key: scopedKey, id })
        if (scopedKey) setItem(scopedKey, id)
    }, [scopedKey, setItem])

    return {
        ...useFolderOptions(folderId, rootLabel),
        onSelect
    }
}
