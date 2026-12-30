import { parseFootnoteLink } from './footnote-target'
import { EMBED_CLASS } from '@/shared/constants/embeds'
import { PREVIEW_CLICK_TYPES } from '@/features/editor/dom/constants/preview-click'
import { TASK_CHECKBOX_SELECTOR } from '@/shared/constants/tasks'
import { WINDOW_ATTRIBUTE, WINDOW_START_ATTRIBUTE } from '@/features/editor/dom/constants/virtual-read'
import { CODE_COPY_SELECTOR, CODE_BLOCK_CLASS } from '@/features/editor/dom/constants/code-copy'

export const resolvePreviewClick = (target, container) => {
    const copyButton = target.closest(CODE_COPY_SELECTOR)

    if (copyButton) {
        const code = copyButton.closest(`.${CODE_BLOCK_CLASS}`)?.querySelector('code')
        return { type: PREVIEW_CLICK_TYPES.COPY_CODE, button: copyButton, text: code?.textContent ?? '' }
    }

    const link = target.closest('a')
    if (link) {
        const url = link.getAttribute('href')

        return parseFootnoteLink(url)
            ? { type: PREVIEW_CLICK_TYPES.FOOTNOTE, url }
            : { type: PREVIEW_CLICK_TYPES.LINK, url }
    }

    const image = target.closest('img')
    if (image) return { type: PREVIEW_CLICK_TYPES.IMAGE, url: image.getAttribute('src') }

    if (!target.matches(TASK_CHECKBOX_SELECTOR)) return null

    const scope = target.closest(`[${WINDOW_ATTRIBUTE}]`) ?? container
    const index = [...scope.querySelectorAll(TASK_CHECKBOX_SELECTOR)]
        .filter((checkbox) => !checkbox.closest(`.${EMBED_CLASS}`))
        .indexOf(target)

    if (index === -1) return { type: PREVIEW_CLICK_TYPES.BLOCKED_TASK }

    const start = scope.getAttribute?.(WINDOW_START_ATTRIBUTE)

    return { type: PREVIEW_CLICK_TYPES.TASK, index, start: start == null ? undefined : Number(start) }
}
