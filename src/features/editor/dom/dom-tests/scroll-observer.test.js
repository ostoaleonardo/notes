import { createScrollObserver } from '../virtual-read/scroll-observer'
import { WINDOW_POLL_MS } from '../constants/virtual-read'

const element = (top, height = 100) => ({
    getBoundingClientRect: jest.fn(() => ({ top, bottom: top + height }))
})

const setup = () => {
    const callback = jest.fn()
    const observer = createScrollObserver(callback)

    return { callback, observer }
}

beforeEach(() => {
    jest.useFakeTimers()
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true })
})

afterEach(() => jest.useRealTimers())

const frame = () => jest.advanceTimersByTime(20)

describe('scroll observer', () => {
    test('reports an element near the viewport as intersecting', () => {
        const { callback, observer } = setup()
        const near = element(900)

        observer.observe(near)
        frame()

        expect(callback).toHaveBeenCalledWith([{ target: near, isIntersecting: true }])
    })

    test('does not report an element far below the viewport', () => {
        const { callback, observer } = setup()

        observer.observe(element(5000))
        frame()

        expect(callback).not.toHaveBeenCalled()
    })

    test('reports an element again only when its state changes', () => {
        const { callback, observer } = setup()
        const target = element(5000)

        observer.observe(target)
        frame()
        target.getBoundingClientRect.mockReturnValue({ top: 100, bottom: 200 })
        window.dispatchEvent(new Event('scroll'))
        frame()
        window.dispatchEvent(new Event('scroll'))
        frame()

        expect(callback).toHaveBeenCalledTimes(1)
        expect(callback).toHaveBeenCalledWith([{ target, isIntersecting: true }])
    })

    test('reports an element that left the viewport', () => {
        const { callback, observer } = setup()
        const target = element(100)

        observer.observe(target)
        frame()
        target.getBoundingClientRect.mockReturnValue({ top: -9000, bottom: -8900 })
        window.dispatchEvent(new Event('scroll'))
        frame()

        expect(callback).toHaveBeenLastCalledWith([{ target, isIntersecting: false }])
    })

    test('stops listening once disconnected', () => {
        const { callback, observer } = setup()

        observer.observe(element(100))
        observer.disconnect()
        window.dispatchEvent(new Event('scroll'))
        frame()

        expect(callback).not.toHaveBeenCalled()
    })

    test('notices an element that came near without any scroll event', () => {
        const { callback, observer } = setup()
        const target = element(5000)

        observer.observe(target)
        frame()
        target.getBoundingClientRect.mockReturnValue({ top: 100, bottom: 200 })
        jest.advanceTimersByTime(WINDOW_POLL_MS + 20)

        expect(callback).toHaveBeenCalledWith([{ target, isIntersecting: true }])
    })
})
