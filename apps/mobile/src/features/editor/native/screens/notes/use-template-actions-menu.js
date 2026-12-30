
import { useCommonActionsMenu } from './use-common-actions-menu'

export const useTemplateActionsMenu = ({
    onTrigger,
    onSetMode,
    onOpenVersionHistory,
    onOpenDeleteDialog
}) => {
    const common = useCommonActionsMenu({
        onTrigger,
        onSetMode,
        onOpenVersionHistory,
        onOpenDeleteDialog
    })

    return [
        [
            common.code,
            common.versionHistory
        ],
        [common.remove]
    ]
}
