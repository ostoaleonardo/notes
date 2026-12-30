import { findHeadingElement } from '../virtual-read/heading-target'

const windowWith = (html) => {
    const element = document.createElement('div')
    element.innerHTML = html

    return element
}

describe('finding the heading element of a window', () => {
    const element = windowWith('<h1>Intro</h1><p>x</p><h2>Setup</h2><h2>Setup</h2>')

    test('picks the heading with the same text and occurrence', () => {
        const location = { text: 'Setup', indexInBlock: 2, occurrence: 1 }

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
