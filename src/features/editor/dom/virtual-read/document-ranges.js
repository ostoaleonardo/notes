const lastEnd = (readIndex) => readIndex.blocks[readIndex.blocks.length - 1].end

export const readDocumentRanges = (view, fallbackText, readIndex, ranges) => {
    const doc = view?.state.doc
    const length = doc ? doc.length : fallbackText?.length

    if (length !== lastEnd(readIndex)) {
        throw new Error('note text and read index are out of sync')
    }

    return ranges.map(([from, to]) => (doc ? doc.sliceString(from, to) : fallbackText.slice(from, to)))
}
