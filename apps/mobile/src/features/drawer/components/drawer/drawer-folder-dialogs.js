import { RenameFolderDialog } from '@/shared/components/rename-folder-dialog'
import { DeleteFolderDialog } from '@/shared/components/delete-folder-dialog'
import { AddSubfolder } from '@/features/drawer/screens/dialogs/add-subfolder'

export const DrawerFolderDialogs = ({ dialogs }) => (
    <>
        <RenameFolderDialog
            visible={dialogs.editFolderPath !== null}
            folderPath={dialogs.editFolderPath}
            onDismiss={dialogs.onDismissEdit}
        />
        <AddSubfolder
            visible={dialogs.subfolderParentPath !== null}
            parentPath={dialogs.subfolderParentPath}
            onDismiss={dialogs.onDismissSubfolder}
        />
        <DeleteFolderDialog
            visible={dialogs.deletePath !== null}
            folderPath={dialogs.deletePath}
            onDismiss={dialogs.onDismissDelete}
        />
    </>
)
