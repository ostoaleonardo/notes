const { getAliases } = require('@notes/shared/utils/wiki-links')
const { mapOutsideCode } = require('@notes/shared/utils/outside-code')
const { bodyOf } = require('@notes/shared/utils/note-body-of')

const MENTION_WORD_CHARS = 'A-Za-z0-9_\\u00C0-\\u024F'
const MENTION_EXCLUDED_PREFIX = '#'
const MENTION_EXISTING_LINKS_SOURCE = '\\[\\[[^\\]]*\\]\\]|\\[[^\\]]*\\]\\([^)]*\\)'

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const getMentionNames = (target) => (
    [...new Set([target.title, ...getAliases(target)].map((name) => (name || '').trim()).filter(Boolean))]
        .sort((a, b) => b.length - a.length)
)

const buildMentionPattern = (names) => {
    const alternatives = names.map(escapeRegExp).join('|')

    return new RegExp(
        `${MENTION_EXISTING_LINKS_SOURCE}|(?<![${MENTION_WORD_CHARS}${MENTION_EXCLUDED_PREFIX}])(?:${alternatives})(?![${MENTION_WORD_CHARS}])`,
        'gi'
    )
}

const mapMentions = (text, pattern, onMention) => mapOutsideCode(text, (segment) => segment.replace(
    pattern,
    (match) => (match.startsWith('[') ? match : onMention(match))
))

const hasMention = (text, pattern) => {
    let found = false
    mapMentions(text, pattern, (match) => {
        found = true
        return match
    })
    return found
}

const linkMentions = (text, target) => {
    const names = getMentionNames(target)
    if (!names.length) return text

    return mapMentions(text, buildMentionPattern(names), (match) => (
        match === target.title ? `[[${match}]]` : `[[${target.title}|${match}]]`
    ))
}

const findUnlinkedMentions = (target, notes, { linked = new Set(), bodies } = {}) => {
    const names = getMentionNames(target)
    if (!names.length) return []

    const probe = new RegExp(names.map(escapeRegExp).join('|'), 'i')
    const pattern = buildMentionPattern(names)

    return notes.filter((note) => {
        if (note.path === target.path || linked.has(note.path)) return false

        const body = bodyOf(note, bodies)

        return probe.test(body) && hasMention(body, pattern)
    })
}


module.exports = { findUnlinkedMentions, linkMentions }
