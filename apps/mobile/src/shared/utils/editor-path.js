import { ANCHOR_PARAM } from '@notes/shared/constants/block-refs'
import { ROUTES } from '@/shared/constants/routes'
import { isTemplatePath, templateFilenameOf } from '@/shared/utils/template-path'

export const getEditorPath = (notePath, anchor) => {
    if (isTemplatePath(notePath)) {
        return ROUTES.EDIT_TEMPLATE + encodeURIComponent(templateFilenameOf(notePath))
    }

    const route = ROUTES.EDIT_NOTE + encodeURIComponent(notePath)
    return anchor ? `${route}?${ANCHOR_PARAM}=${encodeURIComponent(anchor)}` : route
}

export const getEditorNavigation = (notePath, currentPath) => ({
    path: getEditorPath(notePath),
    replace: !!currentPath
})
