import { createVirtualReader } from '../virtual-read/virtual-reader'
import { WINDOW_LOAD_TIMEOUT_MS } from '../constants/virtual-read'

const blocks = (count) => Array.from({ length: count }, (_, index) => ({
    start: index * 10,
    end: index * 10 + 10,
    lineCount: 5
}))

const setup = (count, options = {}) => {
    const container = document.createElement('div')
    const observer = { observe: jest.fn(), disconnect: jest.fn() }
    let notify = () => {}
    const renderWindow = jest.fn(async (block) => `<p>block ${block.start}</p>`)

    const reader = createVirtualReader({
        container,
        blocks: blocks(count),
        renderWindow,
        createObserver: (callback) => {
            notify = callback
            return observer
        },
        maxRendered: 2,
        ...options
    })

    const show = (index, isIntersecting = true) => notify([{
        target: container.children[index],
        isIntersecting
    }])

    return { container, reader, renderWindow, observer, show }
}

const flush = () => new Promise((resolve) => {
    setTimeout(resolve, 0)
})

describe('virtual reader', () => {
    test('creates one placeholder per block sized by its line count', () => {
        const { container, observer } = setup(3)

        expect(container.children).toHaveLength(3)
        expect(container.children[0].style.height).toBe('5lh')
        expect(observer.observe).toHaveBeenCalledTimes(3)
    })

    test('renders a window when it becomes visible', async () => {
        const { container, show } = setup(3)

        show(1)
        await flush()

        expect(container.children[1].innerHTML).toBe('<p>block 10</p>')
        expect(container.children[1].style.height).toBe('')
        expect(container.children[0].innerHTML).toBe('')
    })

    test('renders a window only once while it stays visible', async () => {
        const { renderWindow, show } = setup(2)

        show(0)
        show(0)
        await flush()
        show(0)
        await flush()

        expect(renderWindow).toHaveBeenCalledTimes(1)
    })

    test('tells the caller about each rendered window', async () => {
        const onRendered = jest.fn()
        const { container, show } = setup(2, { onRendered })

        show(0)
        await flush()

        expect(onRendered).toHaveBeenCalledWith(container.children[0], expect.any(Function))
    })

    test('frees the windows farthest from the one just rendered', async () => {
        const { container, show } = setup(5)

        for (const index of [0, 1, 2, 3]) {
            show(index)
            await flush()
            show(index, false)
        }

        const rendered = [...container.children].map((element) => element.innerHTML !== '')

        expect(rendered).toEqual([false, false, true, true, false])
    })

    test('keeps the measured height of a window it frees', async () => {
        const { container, show } = setup(4)
        Object.defineProperty(container.children[0], 'offsetHeight', { value: 321 })

        for (const index of [0, 1, 2]) {
            show(index)
            await flush()
            show(index, false)
        }

        expect(container.children[0].style.height).toBe('321px')
    })

    test('never frees a window that is on screen', async () => {
        const { container, show } = setup(4)

        for (const index of [0, 1, 2]) {
            show(index)
            await flush()
        }

        expect([...container.children].slice(0, 3).every((element) => element.innerHTML !== '')).toBe(true)
    })

    test('renders again the windows that were drawn when refreshed', async () => {
        const { renderWindow, show, reader } = setup(2)

        show(0)
        await flush()
        reader.refresh()
        await flush()

        expect(renderWindow).toHaveBeenCalledTimes(2)
    })

    test('ignores a render that finishes after it was destroyed', async () => {
        const { container, show, reader } = setup(2)

        show(0)
        reader.destroy()
        await flush()

        expect(container.children[0].innerHTML).toBe('')
    })

    test('reports a failed render and allows trying again', async () => {
        const onError = jest.fn()
        const renderWindow = jest.fn()
            .mockRejectedValueOnce(new Error('boom'))
            .mockResolvedValue('<p>ok</p>')
        const { container, show } = setup(1, { renderWindow, onError })

        show(0)
        await flush()
        show(0, false)
        show(0)
        await flush()

        expect(onError).toHaveBeenCalledTimes(1)
        expect(container.children[0].innerHTML).toBe('<p>ok</p>')
    })

    test('disconnects the observer when destroyed', () => {
        const { reader, observer } = setup(1)

        reader.destroy()

        expect(observer.disconnect).toHaveBeenCalled()
    })

    test('skips a queued window that left the screen before its turn', async () => {
        const renderWindow = jest.fn(async (block) => `<p>${block.start}</p>`)
        const { container, show } = setup(3, { renderWindow })
        const notify = (flags) => flags.forEach((flag, index) => show(index, flag))

        notify([true, true, true])
        notify([false, false, true])
        await flush()
        await flush()

        expect(renderWindow.mock.calls.map(([block]) => block.start)).toEqual([0, 20])
        expect(container.children[1].innerHTML).toBe('')
    })

    test('does not retry a failed window until it leaves and returns', async () => {
        const renderWindow = jest.fn().mockRejectedValue(new Error('boom'))
        const { show } = setup(1, { renderWindow, onError: jest.fn() })

        show(0)
        await flush()
        await flush()

        expect(renderWindow).toHaveBeenCalledTimes(1)
    })

    test('shows a slow window when it finishes instead of discarding it', async () => {
        jest.useFakeTimers()

        const renderWindow = jest.fn()
            .mockReturnValueOnce(new Promise((resolve) => {
                setTimeout(resolve, WINDOW_LOAD_TIMEOUT_MS * 2, '<p>slow</p>')
            }))
            .mockReturnValue(new Promise(() => {}))
        const { container, show } = setup(1, { renderWindow, onError: jest.fn() })

        show(0)
        await jest.advanceTimersByTimeAsync(WINDOW_LOAD_TIMEOUT_MS * 2 + 10)

        expect(container.children[0].innerHTML).toBe('<p>slow</p>')

        jest.useRealTimers()
    })

    test('waits twice as long before each new retry', async () => {
        jest.useFakeTimers()

        const renderWindow = jest.fn(() => new Promise(() => {}))
        const { show, reader } = setup(1, { renderWindow, onError: jest.fn() })

        show(0)
        await jest.advanceTimersByTimeAsync(WINDOW_LOAD_TIMEOUT_MS * 3 - 10)

        expect(renderWindow).toHaveBeenCalledTimes(2)

        await jest.advanceTimersByTimeAsync(20)

        expect(renderWindow).toHaveBeenCalledTimes(3)

        reader.destroy()
        jest.useRealTimers()
    })

    test('retries a window whose read never answered', async () => {
        jest.useFakeTimers()

        const renderWindow = jest.fn()
            .mockReturnValueOnce(new Promise(() => {}))
            .mockResolvedValue('<p>ok</p>')
        const { container, show } = setup(1, { renderWindow, onError: jest.fn() })

        show(0)
        await jest.advanceTimersByTimeAsync(WINDOW_LOAD_TIMEOUT_MS + 10)

        expect(renderWindow).toHaveBeenCalledTimes(2)
        expect(container.children[0].innerHTML).toBe('<p>ok</p>')

        jest.useRealTimers()
    })

    describe('revealing a window', () => {
        beforeEach(() => {
            document.documentElement.scrollTo = jest.fn()
        })

        test('scrolls the placeholder into view and answers once the window renders', async () => {
            const { container, reader, show } = setup(3)
            const onReady = jest.fn()

            reader.reveal(2, onReady)

            expect(document.documentElement.scrollTo).toHaveBeenCalled()
            expect(onReady).not.toHaveBeenCalled()

            show(2)
            await flush()

            expect(onReady).toHaveBeenCalledWith(container.children[2])
        })

        test('answers at once when the window is already rendered', async () => {
            const { container, reader, show } = setup(3)
            const onReady = jest.fn()

            show(1)
            await flush()
            reader.reveal(1, onReady)

            expect(onReady).toHaveBeenCalledWith(container.children[1])
        })

        test('answers only for the window that was asked for', async () => {
            const { reader, show } = setup(3)
            const onReady = jest.fn()

            reader.reveal(2, onReady)
            show(0)
            await flush()

            expect(onReady).not.toHaveBeenCalled()
        })

        test('answers only once', async () => {
            const { reader, show } = setup(3)
            const onReady = jest.fn()

            reader.reveal(0, onReady)
            show(0)
            await flush()
            reader.refresh()
            await flush()

            expect(onReady).toHaveBeenCalledTimes(1)
        })

        test('refuses a window that does not exist', () => {
            const { reader } = setup(2)

            expect(reader.reveal(9, jest.fn())).toBe(false)
        })
    })
})
