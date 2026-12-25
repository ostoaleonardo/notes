const sameRanges = (a, b) => a.length === b.length && a.every((item, index) => (
    item.start === b[index].start && item.end === b[index].end
))

const sameUses = (a, b) => a.length === b.length && a.every((used, position) => (
    used.index === b[position].index && used.before === b[position].before
))

const sameBlockFootnotes = (a, b) => a.every((block, position) => sameUses(block.footnotes, b[position].footnotes))

const sameFootnotes = (a, b) => a.length === b.length && a.every((footnote, position) => (
    footnote.label === b[position].label
    && footnote.references === b[position].references
    && footnote.firstBlock === b[position].firstBlock
))

const sameHeadings = (a, b) => a.length === b.length && a.every((heading, position) => (
    heading.level === b[position].level
    && heading.text === b[position].text
    && heading.block === b[position].block
))

export const sameReadIndex = (a, b) => (
    !!a && !!b
    && a.bodyStart === b.bodyStart
    && sameRanges(a.blocks, b.blocks)
    && sameRanges(a.definitions, b.definitions)
    && sameBlockFootnotes(a.blocks, b.blocks)
    && sameFootnotes(a.footnotes, b.footnotes)
    && sameHeadings(a.headings, b.headings)
)
