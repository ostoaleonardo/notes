export const SCROLL_BLOCK = {
    START: 'start',
    CENTER: 'center'
}

export const scrollToElement = (element, block = SCROLL_BLOCK.CENTER) => {
    const scroller = document.scrollingElement ?? document.documentElement
    const { top, height } = element.getBoundingClientRect()
    const margin = block === SCROLL_BLOCK.START ? 0 : (window.innerHeight - height) / 2

    scroller.scrollTo(0, scroller.scrollTop + top - margin)
}
