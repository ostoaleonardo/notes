import { highlightCode } from '@lezer/highlight'

import { findCodeLanguage } from './code-languages'
import { previewHighlighter } from './syntax-highlight-style'

import { fillTemplate } from '@notes/shared/utils/fill-template'

import { CODE_FENCE_LANGUAGE_PATTERN, SYNTAX_SPAN_TEMPLATE } from '@notes/editor/dom/constants/syntax-highlighting'

export const highlightFence = (code, info, escapeHtml) => {
    const language = findCodeLanguage(info)?.support?.language

    if (!language) return ''
    let html = ''

    highlightCode(
        code,
        language.parser.parse(code),
        previewHighlighter,
        (text, classes) => {
            html += classes ? fillTemplate(SYNTAX_SPAN_TEMPLATE, { classes, text: escapeHtml(text) }) : escapeHtml(text)
        },
        () => {
            html += '\n'
        }
    )

    return html
}

export const findPendingFenceLanguages = (text) => {
    const infos = new Set(Array.from(text.matchAll(CODE_FENCE_LANGUAGE_PATTERN), (match) => match[1]))

    return [...infos].map(findCodeLanguage).filter((language) => language && !language.support)
}
