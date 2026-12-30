import { useBacklinksHtml } from './use-backlinks-html'

import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'

export function useEditorPreview({ id, mode, value, showBacklinks, virtual }) {
    const reading = mode === EDITOR_MODES.READ
    const backlinksHtml = useBacklinksHtml(id, reading && showBacklinks)

    return { readValue: reading && !virtual ? value : '', backlinksHtml }
}
