import { HEADING_SELECTOR } from '@/shared/constants/headings'
import { normalizeHeading } from '@/shared/utils/headings'

export const findHeadingElement = (windowElement, location) => {
    const all = [...windowElement.querySelectorAll(HEADING_SELECTOR)]
    const name = normalizeHeading(location.text)
    const same = all.filter((element) => normalizeHeading(element.textContent) === name)

    return same[location.occurrence] || all[location.indexInBlock] || null
}
