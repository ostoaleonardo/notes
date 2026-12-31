import { Facet, StateEffect } from '@codemirror/state'

import { fullSyntaxTree } from './full-syntax-tree'
import { createReadCache, resolveReadContext } from './read-resolution'
import { findOwnLine, findWikiLinkRanges } from './live-formatting/wiki-links'
import { createResolutionPlugin, createResolvedField, lastValue } from './resolution-plugin'
import { parseNoteMarkdown, renderReadHtml } from '../shared/markdown-dom-render-html'
import { parseEmbedMedia } from '@notes/editor/shared/utils/embed-media'
import { isFileLinkTarget } from '@notes/shared/utils/file-links'

import { WIKI_EMBED_OPENING } from '@notes/shared/constants/embeds'

export const noteEmbedRendererFacet = Facet.define({ combine: lastValue })

export const noteEmbedsResolved = StateEffect.define()

export const noteEmbedField = createResolvedField(noteEmbedsResolved)

const renderNoteEmbed = async (target, services) => {
    const parsed = parseNoteMarkdown(`![[${target}]]`)
    const context = await resolveReadContext(parsed, services, createReadCache())

    return context.embeds.get(target) ? renderReadHtml(parsed, context) : null
}

export const renderNoteEmbeds = async (targets, services) => Object.fromEntries(
    await Promise.all(targets.map(async (target) => [target, await renderNoteEmbed(target, services)]))
)

const isNoteTarget = (target) => !parseEmbedMedia(target).kind && !isFileLinkTarget(target)

const collectNoteTargets = (state) => {
    const text = state.doc.toString()
    if (!text.includes(WIKI_EMBED_OPENING)) return []

    return findWikiLinkRanges(fullSyntaxTree(state), text)
        .filter(({ isEmbed, linkText, from, to }) => (
            isEmbed && isNoteTarget(linkText.trim()) && findOwnLine(text, from, to)
        ))
        .map(({ linkText }) => linkText)
}

export const noteEmbedResolution = [
    noteEmbedField,
    createResolutionPlugin({
        resolverFacet: noteEmbedRendererFacet,
        field: noteEmbedField,
        resolvedEffect: noteEmbedsResolved,
        collectTargets: collectNoteTargets
    })
]
