import { layoutFocusRing } from '../focus-navigation'

describe('layout focus ring', () => {
    const options = {
        width: 400,
        height: 700,
        nodeWidth: 128,
        nodeHeight: 36,
        reserve: 80,
        margin: 16,
        maxAspect: 10
    }

    test('centers the focus above the reserved space', () => {
        const { center } = layoutFocusRing({ ...options, count: 3 })

        expect(center).toEqual({ x: 200, y: 310 })
    })

    test('places the first satellite at the top and keeps all of them inside the stage', () => {
        const { positions, center } = layoutFocusRing({ ...options, count: 6 })

        expect(positions).toHaveLength(6)
        expect(positions[0].x).toBeCloseTo(center.x)
        expect(positions[0].y).toBeLessThan(center.y)

        positions.forEach((position) => {
            expect(position.x - 64).toBeGreaterThanOrEqual(0)
            expect(position.x + 64).toBeLessThanOrEqual(options.width)
            expect(position.y - 18).toBeGreaterThanOrEqual(0)
            expect(position.y + 18).toBeLessThanOrEqual(options.height - options.reserve)
        })
    })

    test.each([1, 2, 3, 4, 5, 6])('never overlaps satellites with %i per page', (count) => {
        const { positions } = layoutFocusRing({ ...options, count })

        positions.forEach((a, i) => positions.slice(i + 1).forEach((b) => {
            const overlapX = Math.abs(a.x - b.x) < options.nodeWidth
            const overlapY = Math.abs(a.y - b.y) < options.nodeHeight

            expect(overlapX && overlapY).toBe(false)
        }))
    })

    test('limits the vertical stretch of the ring to the maximum aspect', () => {
        const { positions, center } = layoutFocusRing({ ...options, count: 6, maxAspect: 1.5 })

        expect(center.y - positions[0].y).toBeCloseTo(120 * 1.5)
    })

    test('returns no positions without satellites', () => {
        expect(layoutFocusRing({ ...options, count: 0 }).positions).toEqual([])
    })
})
