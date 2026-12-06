import { useCallback, useMemo, useState } from 'react'

export const useFolderDialogs = () => {
    const [editFolderPath, setEditFolderPath] = useState(null)
    const [subfolderParentPath, setSubfolderParentPath] = useState(null)
    const [deletePath, setDeletePath] = useState(null)

    const onDismissEdit = useCallback(() => setEditFolderPath(null), [])
    const onDismissSubfolder = useCallback(() => setSubfolderParentPath(null), [])
    const onDismissDelete = useCallback(() => setDeletePath(null), [])

    return useMemo(() => ({
        editFolderPath,
        subfolderParentPath,
        deletePath,
        onEdit: setEditFolderPath,
        onAddSubfolder: setSubfolderParentPath,
        onDelete: setDeletePath,
        onDismissEdit,
        onDismissSubfolder,
        onDismissDelete
    }), [editFolderPath, subfolderParentPath, deletePath, onDismissEdit, onDismissSubfolder, onDismissDelete])
}
