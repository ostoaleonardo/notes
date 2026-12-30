import {
    READ_INDEX_COLUMNS_VERSION,
    READ_INDEX_COLUMNS_VERSION_MESSAGE
} from '../constants/read-index-columns'

const decodeRanges = ({ starts, lengths }) => {
    let previous = 0

    return starts.map((delta, position) => {
        previous += delta

        return { start: previous, end: previous + lengths[position] }
    })
}

const decodeBlocks = (columns) => {
    const forced = new Set(columns.forced)

    return decodeRanges(columns).map((span, position) => ({
        ...span,
        position,
        firstLine: columns.firstLines[position],
        lineCount: columns.lineCounts[position],
        forced: forced.has(position)
    }))
}

export const decodeReadIndex = (columns) => {
    if (columns.version !== READ_INDEX_COLUMNS_VERSION) {
        throw new Error(READ_INDEX_COLUMNS_VERSION_MESSAGE)
    }

    return {
        bodyStart: columns.bodyStart,
        blocks: decodeBlocks(columns.blocks),
        footnoteCount: columns.footnotes
    }
}
