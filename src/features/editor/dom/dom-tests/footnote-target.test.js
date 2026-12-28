import { findFootnoteElement, hasFootnote, locateFootnote, parseFootnoteLink } from '../footnote-target'

const INDEX = {
    blocks: [{ lineCount: 4 }, { lineCount: 4 }, { lineCount: 4 }],
    footnoteCount: 2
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
    test('sends a reference to the footer window at the end', async () => {
        const footnoteBlock = jest.fn()
        const location = await locateFootnote(parseFootnoteLink('#fn1'), INDEX, footnoteBlock)

        expect(location).toEqual({ block: 3 })
        expect(footnoteBlock).not.toHaveBeenCalled()
    })

    test('asks the note owner for the block of the first reference', async () => {
        const footnoteBlock = jest.fn().mockResolvedValue(2)
        const location = await locateFootnote(parseFootnoteLink('#fnref2'), INDEX, footnoteBlock)

        expect(location).toEqual({ block: 2 })
        expect(footnoteBlock).toHaveBeenCalledWith(2)
    })

    test('knows a footnote the note does not have', () => {
        expect(hasFootnote(parseFootnoteLink('#fn2'), INDEX)).toBe(true)
        expect(hasFootnote(parseFootnoteLink('#fn9'), INDEX)).toBe(false)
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
