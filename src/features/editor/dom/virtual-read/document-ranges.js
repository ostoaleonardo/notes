const lastEnd = (readIndex) => readIndex.blocks[readIndex.blocks.length - 1].end

export const readDocumentRanges = async ({ view, readIndex, ranges, readRemote }) => {
    const doc = view?.state.doc
    const length = lastEnd(readIndex)

    if (doc && doc.length === length) return ranges.map(([from, to]) => doc.sliceString(from, to))

    return readRemote(ranges, length)
}
