import {
    BRACKET_LABEL_PATTERN,
    DEFINITION_LABEL_PATTERN,
    FOOTNOTE_LABEL_PREFIX,
    HOISTED_SEPARATOR,
    WHITESPACE_RUN_PATTERN
} from '../constants/virtual-read'

const normalize = (label) => label.trim().replace(WHITESPACE_RUN_PATTERN, ' ').toLowerCase()

const footnoteKey = (label) => FOOTNOTE_LABEL_PREFIX + label.trim()

const keyOf = (isFootnote, label) => (isFootnote ? footnoteKey(label) : normalize(label))

export const indexDefinitions = (texts) => {
    const byLabel = new Map()

    texts.forEach((text) => {
        const match = DEFINITION_LABEL_PATTERN.exec(text)
        if (!match) return

        const key = keyOf(match[1] === FOOTNOTE_LABEL_PREFIX, match[2])
        if (!byLabel.has(key)) byLabel.set(key, text)
    })

    return byLabel
}

export const withDefinitions = (blockText, byLabel) => {
    if (byLabel.size === 0) return blockText

    const needed = new Set()

    for (const match of blockText.matchAll(BRACKET_LABEL_PATTERN)) {
        const key = keyOf(match[1] === FOOTNOTE_LABEL_PREFIX, match[2])
        if (byLabel.has(key)) needed.add(key)
    }

    if (needed.size === 0) return blockText

    const hoisted = [...needed].map((key) => byLabel.get(key).trimEnd())

    return [blockText.trimEnd(), ...hoisted].join(HOISTED_SEPARATOR)
}
