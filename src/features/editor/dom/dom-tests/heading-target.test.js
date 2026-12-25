import { findHeadingElement, locateHeading } from '../virtual-read/heading-target'

const HEADINGS = [
    { level: 1, text: 'Intro', block: 0 },
    { level: 2, text: 'Setup', block: 0 },
    { level: 2, text: 'Setup', block: 0 },
    { level: 1, text: 'Usage', block: 2 },
    { level: 2, text: 'Setup', block: 2 }
]

const windowWith = (html) => {
    const element = document.createElement('div')
    element.innerHTML = html

    return element
}

describe('locating a heading in the read index', () => {
    test('finds a heading by its position in the outline', () => {
        expect(locateHeading(HEADINGS, { headingIndex: 3 })).toMatchObject({ block: 2, text: 'Usage' })
    })

    test('finds a heading by name ignoring case and spacing', () => {
        expect(locateHeading(HEADINGS, { anchor: '  usage ' })).toMatchObject({ block: 2 })
    })

    test('takes the first heading with that name', () => {
        expect(locateHeading(HEADINGS, { anchor: 'Setup' })).toMatchObject({ block: 0, occurrence: 0 })
    })

    test('counts the earlier headings with the same name in its block', () => {
        expect(locateHeading(HEADINGS, { headingIndex: 2 })).toMatchObject({ indexInBlock: 2, occurrence: 1 })
    })

    test('counts only the headings of its own block', () => {
        expect(locateHeading(HEADINGS, { headingIndex: 4 })).toMatchObject({ indexInBlock: 1, occurrence: 0 })
    })

    test('answers nothing for a name that is not in the note', () => {
        expect(locateHeading(HEADINGS, { anchor: 'Missing' })).toBeNull()
    })

    test('answers nothing for a position past the last heading', () => {
        expect(locateHeading(HEADINGS, { headingIndex: 9 })).toBeNull()
    })
})

describe('finding the heading element of a window', () => {
    const element = windowWith('<h1>Intro</h1><p>x</p><h2>Setup</h2><h2>Setup</h2>')

    test('picks the heading with the same text and occurrence', () => {
        const location = locateHeading(HEADINGS, { headingIndex: 2 })

        expect(findHeadingElement(element, location)).toBe(element.querySelectorAll('h2')[1])
    })

    test('falls back to the position in the block when the text differs', () => {
        const marked = windowWith('<h1>Intro</h1><h2>Set<em>up</em> now</h2>')
        const location = { text: 'Setup', indexInBlock: 1, occurrence: 0 }

        expect(findHeadingElement(marked, location)).toBe(marked.querySelector('h2'))
    })

    test('answers nothing when the window has no such heading', () => {
        expect(findHeadingElement(windowWith('<p>none</p>'), { text: 'a', indexInBlock: 0, occurrence: 0 })).toBeNull()
    })
})
