import {
    READ_INDEX_COLUMNS_VERSION,
    READ_INDEX_COLUMNS_VERSION_MESSAGE
} from '../constants/read-index-columns'

const range = (length) => Array.from({ length }, (_, position) => position)

const decodeRanges = ({ starts, lengths }) => {
    let previous = 0

    return starts.map((delta, position) => {
        previous += delta

        return { start: previous, end: previous + lengths[position] }
    })
}

const decodeBlocks = (columns) => {
    const forced = new Set(columns.forced)
    let cursor = 0

    return decodeRanges(columns).map((span, position) => {
        const footnotes = range(columns.useCounts[position]).map(() => {
            const used = { index: columns.uses[cursor], before: columns.uses[cursor + 1] }
            cursor += 2

            return used
        })

        return {
            ...span,
            firstLine: columns.firstLines[position],
            lineCount: columns.lineCounts[position],
            forced: forced.has(position),
            footnotes
        }
    })
}

export const decodeReadIndex = (columns) => {
    if (columns.version !== READ_INDEX_COLUMNS_VERSION) {
        throw new Error(READ_INDEX_COLUMNS_VERSION_MESSAGE)
    }

    const footnoteDefinitions = new Set(columns.definitions.footnote)

    return {
        bodyStart: columns.bodyStart,
        blocks: decodeBlocks(columns.blocks),
        definitions: decodeRanges(columns.definitions).map((span, position) => ({
            ...span,
            footnote: footnoteDefinitions.has(position)
        })),
        footnotes: columns.footnotes.labels.map((label, position) => ({
            label,
            references: columns.footnotes.references[position],
            firstBlock: columns.footnotes.firstBlocks[position]
        })),
        headings: columns.headings.texts.map((text, position) => ({
            level: columns.headings.levels[position],
            text,
            block: columns.headings.blocks[position]
        }))
    }
}
