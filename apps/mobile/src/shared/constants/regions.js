export const REGION = {
    OPEN: 'open',
    FENCE: 'fence',
    COMMENT: 'comment',
    RAW_HTML: 'raw-html',
    MATH: 'math'
}

export const FENCE_OPEN_PATTERN = /^[ \t]{0,3}(`{3,}|~{3,})/
export const COMMENT_OPEN = '<!--'
export const COMMENT_CLOSE = '-->'
export const MATH_FENCE = '$$'
export const RAW_HTML_OPEN_PATTERN = /^ {0,3}<(pre|script|style|textarea)(?:[\s>]|$)/i
export const RAW_HTML_CLOSE_PATTERN = /<\/(pre|script|style|textarea)>/i
