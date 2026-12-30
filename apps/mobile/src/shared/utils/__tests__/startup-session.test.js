describe('take a startup step once', () => {
    let takeOnce

    beforeEach(() => {
        jest.isolateModules(() => {
            ({ takeOnce } = require('../startup-session'))
        })
    })

    test('allows the first take of a step', () => {
        expect(takeOnce('first')).toBe(true)
    })

    test('refuses the second take of the same step', () => {
        takeOnce('first')

        expect(takeOnce('first')).toBe(false)
    })

    test('keeps other steps independent', () => {
        takeOnce('first')

        expect(takeOnce('second')).toBe(true)
    })
})
