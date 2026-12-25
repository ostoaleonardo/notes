const sameRanges = (a, b) => a.length === b.length && a.every((item, index) => (
    item.start === b[index].start && item.end === b[index].end
))

export const sameReadIndex = (a, b) => (
    !!a && !!b
    && a.bodyStart === b.bodyStart
    && sameRanges(a.blocks, b.blocks)
    && sameRanges(a.definitions, b.definitions)
)
