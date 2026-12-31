import { parseNoteMarkdown } from '../shared/markdown-dom-render-html'

import { EMBED_MAX_DEPTH, HOST_NOTE_PATH } from '@notes/shared/constants/embeds'
import { missingWikiLinkDetails } from '@notes/shared/utils/wiki-links'

export const createReadCache = () => ({
    details: new Map(),
    media: new Map(),
    local: new Map(),
    embeds: new Map()
})

const unknownOf = (items, known) => [...new Set(items)].filter((item) => !known.has(item))

const ask = (items, request) => (items.length ? request(items) : Promise.resolve({}))

const childrenOf = (level, cache) => [...new Set(
    level.flatMap((parsed) => parsed.embedTargets)
        .map((target) => cache.embeds.get(target)?.parsed)
        .filter(Boolean)
)]

const ownerOf = (parsed) => parsed.env.notePath ?? HOST_NOTE_PATH

const knownMediaOf = (cache, owner) => {
    if (!cache.media.has(owner)) cache.media.set(owner, new Map())

    return cache.media.get(owner)
}

const resolveMediaByNote = (level, services, cache) => Promise.all(
    [...new Set(level.map(ownerOf))].map(async (owner) => {
        const known = knownMediaOf(cache, owner)
        const names = unknownOf(
            level.filter((item) => ownerOf(item) === owner).flatMap((item) => item.mediaNames),
            known
        )

        if (!names.length) return

        const media = await services.resolveMedia(names, owner)

        names.forEach((name) => known.set(name, media[name] ?? null))
    })
)

const parseEmbed = (note) => {
    const parsed = parseNoteMarkdown(note.text)
    parsed.env.notePath = note.path

    return { ...note, parsed }
}

export const resolveReadContext = async (parsed, services, cache) => {
    let level = [parsed]

    for (let depth = 0; level.length; depth++) {
        const canEmbed = depth < EMBED_MAX_DEPTH
        const links = unknownOf(level.flatMap((item) => item.targets), cache.details)
        const urls = unknownOf(level.flatMap((item) => item.localUrls), cache.local)
        const embeds = canEmbed ? unknownOf(level.flatMap((item) => item.embedTargets), cache.embeds) : []

        const [details, , local, loaded] = await Promise.all([
            ask(links, services.resolveLinks),
            resolveMediaByNote(level, services, cache),
            ask(urls, services.resolveLocalUrls),
            ask(embeds, services.loadEmbeds)
        ])

        links.forEach((target) => cache.details.set(target, details[target] ?? missingWikiLinkDetails(target)))
        urls.forEach((url) => cache.local.set(url, local[url] ?? url))
        embeds.forEach((target) => cache.embeds.set(
            target,
            loaded[target] ? parseEmbed(loaded[target]) : null
        ))

        level = canEmbed ? childrenOf(level, cache) : []
    }

    return {
        details: new Map(cache.details),
        media: new Map([...cache.media].map(([owner, known]) => [owner, new Map(known)])),
        local: new Map(cache.local),
        embeds: new Map(cache.embeds)
    }
}
