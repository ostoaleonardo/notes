import katex from 'katex'
import MarkdownIt from 'markdown-it'
import texmath from 'markdown-it-texmath'
import footnote from 'markdown-it-footnote'
import taskLists from 'markdown-it-task-lists'

import { groupChunks } from '../dom/read-chunks'
import { markdownItExtras } from '../dom/markdown-it-extras'
import { linearFootnotes } from '../dom/markdown-it-footnote-tail'
import { seededFootnotes } from '../dom/markdown-it-footnote-seed'
import { FOOTNOTE_SEED_ENV } from '../dom/constants/virtual-read'
import { readSegments } from '../dom/markdown-it-read-segments'
import { wikiLinksPlugin } from '../dom/markdown-it-wiki-links'
import { wrapCodeBlock } from '../dom/markdown-dom-code-copy'
import { highlightFence } from '../dom/syntax-highlighting/preview-code-highlight'

import { fillTemplate } from '@notes/shared/utils/fill-template'
import { findInlineTags } from '@notes/shared/utils/inline-tags'
import { sanitizeHtml } from '@notes/shared/utils/sanitize-html'
import { replaceLocalImageUrls } from '@notes/editor/shared/utils/local-images'
import { resolveHtmlImages } from '@notes/editor/shared/utils/relative-image'

import { TAG_LINK_SCHEME } from '@notes/shared/constants/tags'
import { WIKI_LINK_SCHEME } from '@notes/shared/constants/wiki-links'
import {
    PREVIEW_TABLE_CLOSE_TEMPLATE,
    PREVIEW_TABLE_OPEN_TEMPLATE,
    PREVIEW_TABLE_SCROLL_CLASS
} from '@notes/editor/dom/constants/table-widget'
import { MARKDOWN_IT_TOKENS } from '@notes/editor/shared/constants/markdown-it-tokens'
import {
    BLOCKED_LINK_PROTOCOL_PATTERN
} from '@notes/shared/constants/html-sanitize'
import { HOST_NOTE_PATH } from '@notes/shared/constants/embeds'
import { EMPTY_READ_CONTEXT, EMPTY_READER } from '@notes/editor/shared/constants/read-context'

const md = new MarkdownIt({
    html: true,
    linkify: true,
    breaks: true,
    highlight: (code, info) => highlightFence(code, info, (text) => md.utils.escapeHtml(text))
})
    .use(taskLists, { enabled: true })
    .use(texmath, { engine: katex, delimiters: 'dollars' })
    .use(footnote)
    .use(linearFootnotes)
    .use(seededFootnotes)
    .use(markdownItExtras)
    .use(wikiLinksPlugin)
    .use(readSegments)

md.validateLink = (url) => !BLOCKED_LINK_PROTOCOL_PATTERN.test(url.trim())

const defaultLinkOpen = md.renderer.rules.link_open
    || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))

md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const href = tokens[idx].attrGet('href')
    if (href && href.startsWith(WIKI_LINK_SCHEME)) tokens[idx].attrSet('class', 'wiki-link')

    return defaultLinkOpen(tokens, idx, options, env, self)
}

const defaultFence = md.renderer.rules.fence

md.renderer.rules.fence = (tokens, idx, options, env, self) => (
    wrapCodeBlock(defaultFence(tokens, idx, options, env, self))
)

md.renderer.rules.table_open = (tokens, idx, options, env, self) => fillTemplate(PREVIEW_TABLE_OPEN_TEMPLATE, {
    className: PREVIEW_TABLE_SCROLL_CLASS,
    table: self.renderToken(tokens, idx, options)
})

md.renderer.rules.table_close = (tokens, idx, options, env, self) => fillTemplate(PREVIEW_TABLE_CLOSE_TEMPLATE, {
    table: self.renderToken(tokens, idx, options)
})

const renderHtmlToken = (tokens, idx, options, env) => {
    const { content } = tokens[idx]
    const local = env.localMedia?.size ? replaceLocalImageUrls(content, env.localMedia) : content
    const resolved = resolveHtmlImages(local, env.embedMedia)

    return env.sanitizeHtml ? env.sanitizeHtml(resolved) : resolved
}

md.renderer.rules.html_block = renderHtmlToken
md.renderer.rules.html_inline = renderHtmlToken

const buildTextToken = (Token, content) => {
    const token = new Token(MARKDOWN_IT_TOKENS.TEXT, '', 0)
    token.content = content
    return token
}

const splitTagTokens = (token, Token) => {
    const found = findInlineTags(token.content)
    if (found.length === 0) return [token]

    const tokens = []
    let cursor = 0

    for (const { name, from, to } of found) {
        if (from > cursor) tokens.push(buildTextToken(Token, token.content.slice(cursor, from)))

        const open = new Token(MARKDOWN_IT_TOKENS.LINK_OPEN, 'a', 1)
        open.attrs = [['href', TAG_LINK_SCHEME + encodeURIComponent(name)], ['class', 'tag']]

        const close = new Token(MARKDOWN_IT_TOKENS.LINK_CLOSE, 'a', -1)
        tokens.push(open, buildTextToken(Token, token.content.slice(from, to)), close)
        cursor = to
    }

    if (cursor < token.content.length) tokens.push(buildTextToken(Token, token.content.slice(cursor)))

    return tokens
}

md.core.ruler.push('inline_tags', (state) => {
    if (!state.env.tags) return

    state.tokens.filter((block) => block.type === MARKDOWN_IT_TOKENS.INLINE).forEach((block) => {
        let linkDepth = 0

        block.children = block.children.flatMap((token) => {
            if (token.type === MARKDOWN_IT_TOKENS.LINK_OPEN) linkDepth++
            if (token.type === MARKDOWN_IT_TOKENS.LINK_CLOSE) linkDepth--

            const isPlainText = token.type === MARKDOWN_IT_TOKENS.TEXT && linkDepth === 0
            return isPlainText ? splitTagTokens(token, state.Token) : [token]
        })
    })
})

export const renderMarkdownRaw = (text, env = {}) => {
    const { validateLink } = md

    md.validateLink = (url) => !!env.localMedia?.has(url) || validateLink(url)

    try {
        return md.render(text || '', env)
    } finally {
        md.validateLink = validateLink
    }
}

export const renderMarkdownHtml = (text) => (
    sanitizeHtml(renderMarkdownRaw(text, { tags: true }))
)

export const renderInlineHtml = (text, { wikiResolved, embedMedia } = {}) => (
    sanitizeHtml(md.renderInline(text || '', {
        tags: true,
        wikiTargets: new Set(),
        embedTargets: new Set(),
        mediaNames: new Set(),
        wikiResolved,
        embedMedia
    }))
)

const createReadEnv = () => ({
    tags: true,
    segments: true,
    wikiTargets: new Set(),
    embedTargets: new Set(),
    mediaNames: new Set(),
    localUrls: new Set()
})

export const parseNoteMarkdown = (text, footnoteSeed = null) => {
    const env = createReadEnv()

    if (footnoteSeed) env[FOOTNOTE_SEED_ENV] = footnoteSeed

    const tokens = md.parse(text, env)

    return {
        tokens,
        env,
        targets: [...env.wikiTargets],
        embedTargets: [...env.embedTargets],
        mediaNames: [...env.mediaNames],
        localUrls: [...env.localUrls]
    }
}

let lastParsed = { text: null, parsed: null }

export const parseReadMarkdown = (text) => {
    if (!text) return null
    if (lastParsed.text === text) return lastParsed.parsed

    lastParsed = { text, parsed: parseNoteMarkdown(text) }

    return lastParsed.parsed
}

export const createReadRenderer = (parsed, context = EMPTY_READ_CONTEXT) => {
    if (!parsed) return EMPTY_READER

    Object.assign(parsed.env, {
        wikiResolved: context.details,
        mediaByNote: context.media,
        embedMedia: context.media?.get(HOST_NOTE_PATH),
        localMedia: context.local,
        embedLoaded: context.embeds,
        embedStack: [],
        embedDepth: 0
    })

    const chunks = groupChunks(parsed.tokens)

    return {
        count: chunks.length,
        render: (index) => {
            const { from, to } = chunks[index]

            return sanitizeHtml(md.renderer.render(parsed.tokens.slice(from, to), md.options, parsed.env))
        }
    }
}

export const renderReadHtml = (parsed, context = EMPTY_READ_CONTEXT) => {
    const reader = createReadRenderer(parsed, context)

    return Array.from({ length: reader.count }, (_, index) => reader.render(index)).join('')
}
