export const INLINE_MARK_NODE_TYPES = {
    StrongEmphasis: 'cm-live-strong',
    Emphasis: 'cm-live-em',
    Strikethrough: 'cm-live-strike',
    InlineCode: 'cm-live-code'
}

export const ATX_HEADING_LEVELS = {
    ATXHeading1: 1,
    ATXHeading2: 2,
    ATXHeading3: 3,
    ATXHeading4: 4,
    ATXHeading5: 5,
    ATXHeading6: 6
}

export const SETEXT_HEADING_LEVELS = {
    SetextHeading1: 1,
    SetextHeading2: 2
}

export const INLINE_MARK_NODE_NAMES = Object.keys(INLINE_MARK_NODE_TYPES)
export const HEADING_NODE_NAMES = [
    ...Object.keys(ATX_HEADING_LEVELS),
    ...Object.keys(SETEXT_HEADING_LEVELS)
]
export const LINK_NODE_NAMES = ['Link', 'Autolink']
export const IMAGE_NODE_NAMES = ['Image']
export const LIST_NODE_NAMES = ['ListMark', 'TaskMarker']
export const BLOCKQUOTE_NODE_NAMES = ['Blockquote', 'QuoteMark']
export const CODE_BLOCK_NODE_NAMES = ['FencedCode']
export const HORIZONTAL_RULE_NODE_NAMES = ['HorizontalRule']
export const HTML_BLOCK_NODE_NAMES = ['Table', 'HTMLBlock']
export const HTML_NODE_NAMES = ['Table', 'HTMLBlock', 'HTMLTag']
export const HTML_SOURCE_NODE_NAMES = ['HTMLBlock', 'HTMLTag']
export const CODE_RANGE_NODE_NAMES = ['FencedCode', 'InlineCode']

export const MATH_DELIMITER = '$'

export const BLOCK_MATH_PATTERN = /\$\$([^$]+?)\$\$/g
export const INLINE_MATH_PATTERN = /(?<![\w$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\w)/g

export const FOOTNOTE_DEFINITION_PATTERN = /^ {0,3}\[\^([^\]\n]+)\]:/gm
export const FOOTNOTE_REFERENCE_PATTERN = /\[\^([^\]\n]+)\]/g

export const KATEX_RENDER_CACHE_LIMIT = 200
export const HTML_RENDER_CACHE_LIMIT = 100

export const CODE_LABEL_CLASS = 'cm-live-codeblock-label'
export const CODE_FIRST_LINE_CLASS = 'cm-live-codeblock-first'
export const CODE_LAST_LINE_CLASS = 'cm-live-codeblock-last'
export const CODE_FENCED_LAST_LINE_CLASS = 'cm-live-codeblock-last-fence'
export const CODE_HIDDEN_CLASS = 'cm-live-codeblock-hidden'
export const CODE_OPEN_LINE_CLASS = 'cm-live-codeblock-open'
export const CODE_CLOSE_LINE_CLASS = 'cm-live-codeblock-close'
export const CODE_LABEL_PLACEHOLDER = '\u200b'

export const NO_RESOLVED_LINKS = new Map()
export const NO_RESOLVED_MEDIA = new Map()
export const NO_NOTE_EMBEDS = new Map()
