import { SCROLL_BLOCK, scrollToElement } from '../utils/scroll-to-element'

const scroller = { scrollTop: 5000000, scrollTo: jest.fn() }

const elementAt = (top, height) => ({
    getBoundingClientRect: () => ({ top, height })
})

describe('scroll to element', () => {
    beforeEach(() => {
        scroller.scrollTo.mockClear()
        Object.defineProperty(document, 'scrollingElement', { value: scroller, configurable: true })
        window.innerHeight = 800
    })

    test('centers the element by moving the scroll offset', () => {
        scrollToElement(elementAt(163000, 20))

        expect(scroller.scrollTo).toHaveBeenCalledWith(0, 5000000 + 163000 - 390)
    })

    test('puts the element at the top of the view when asked', () => {
        scrollToElement(elementAt(-300, 20), SCROLL_BLOCK.START)

        expect(scroller.scrollTo).toHaveBeenCalledWith(0, 5000000 - 300)
    })
})
