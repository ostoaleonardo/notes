import { findFootnoteElement, locateFootnote, parseFootnoteLink } from '../footnote-target'

const INDEX = {
    blocks: [{ lineCount: 4 }, { lineCount: 4 }, { lineCount: 4 }],
    footnotes: [
        { label: 'a', references: 2, firstBlock: 1 },
        { label: 'b', references: 1, firstBlock: 2 }
    ]
}

const root = (html) => {
    const element = document.createElement('div')
    element.innerHTML = html

    return element
}

describe('footnote link', () => {
    test('is read from the entry and reference hashes', () => {
        expect(parseFootnoteLink('#fn2')).toEqual({ id: 'fn2', kind: 'fn', number: 2 })
        expect(parseFootnoteLink('#fnref1:3')).toEqual({ id: 'fnref1:3', kind: 'fnref', number: 1 })
    })

    test('is ignored for any other hash', () => {
        expect(parseFootnoteLink('#Heading')).toBeNull()
        expect(parseFootnoteLink('#fnx')).toBeNull()
        expect(parseFootnoteLink(null)).toBeNull()
    })
})

describe('locate footnote', () => {
    test('sends a reference to the footer window at the end', () => {
        const link = parseFootnoteLink('#fn1')

        expect(locateFootnote(link, INDEX)).toEqual({ block: 3 })
    })

    test('sends an entry back to the block of its first reference', () => {
        const link = parseFootnoteLink('#fnref2')

        expect(locateFootnote(link, INDEX)).toEqual({ block: 2 })
    })

    test('finds nothing for a footnote the note does not have', () => {
        expect(locateFootnote(parseFootnoteLink('#fn9'), INDEX)).toBeNull()
    })
})

describe('find footnote element', () => {
    test('returns the element with the id of the link', () => {
        const element = root('<sup id="fnref1"></sup><li id="fn1"></li>')

        expect(findFootnoteElement(element, parseFootnoteLink('#fn1')).id).toBe('fn1')
    })

    test('falls back to the first reference when a later one is not drawn', () => {
        const element = root('<sup id="fnref1"></sup>')

        expect(findFootnoteElement(element, parseFootnoteLink('#fnref1:2')).id).toBe('fnref1')
    })
})
