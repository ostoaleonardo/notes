import { HEADING_SELECTOR } from '@/shared/constants/headings'
import { normalizeHeading } from '@/shared/utils/headings'

const sameName = (heading, name) => normalizeHeading(heading.text) === name

export const locateHeading = (headings, { anchor, headingIndex }) => {
    const name = anchor ? normalizeHeading(anchor) : null
    const position = headingIndex != null ? headingIndex : headings.findIndex((heading) => sameName(heading, name))
    const heading = headings[position]

    if (!heading) return null

    const before = headings.slice(0, position).filter((other) => other.block === heading.block)
    const target = normalizeHeading(heading.text)

    return {
        block: heading.block,
        text: heading.text,
        indexInBlock: before.length,
        occurrence: before.filter((other) => sameName(other, target)).length
    }
}

export const findHeadingElement = (windowElement, location) => {
    const all = [...windowElement.querySelectorAll(HEADING_SELECTOR)]
    const name = normalizeHeading(location.text)
    const same = all.filter((element) => normalizeHeading(element.textContent) === name)

    return same[location.occurrence] || all[location.indexInBlock] || null
}
