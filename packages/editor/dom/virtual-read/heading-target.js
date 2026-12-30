import { HEADING_SELECTOR } from '@notes/shared/constants/headings'
import { normalizeHeading } from '@notes/shared/utils/headings'

export const findHeadingElement = (windowElement, location) => {
    const all = [...windowElement.querySelectorAll(HEADING_SELECTOR)]
    const name = normalizeHeading(location.text)
    const same = all.filter((element) => normalizeHeading(element.textContent) === name)

    return same[location.occurrence] || all[location.indexInBlock] || null
}
