import { WINDOW_POLL_MS, WINDOW_REACH_RATIO } from '../constants/virtual-read'

export const createScrollObserver = (callback) => {
    const targets = new Map()
    let frame = 0

    const check = () => {
        frame = 0

        const reach = window.innerHeight * WINDOW_REACH_RATIO
        const changes = []

        targets.forEach((wasNear, element) => {
            const { top, bottom } = element.getBoundingClientRect()
            const isNear = bottom > -reach && top < window.innerHeight + reach

            if (isNear === wasNear) return

            targets.set(element, isNear)
            changes.push({ target: element, isIntersecting: isNear })
        })

        if (changes.length > 0) callback(changes)
    }

    const schedule = () => {
        if (!frame) frame = requestAnimationFrame(check)
    }

    window.addEventListener('scroll', schedule, { passive: true, capture: true })
    window.addEventListener('resize', schedule)

    const poll = setInterval(schedule, WINDOW_POLL_MS)

    return {
        observe: (element) => {
            targets.set(element, false)
            schedule()
        },
        disconnect: () => {
            window.removeEventListener('scroll', schedule, true)
            window.removeEventListener('resize', schedule)
            clearInterval(poll)
            cancelAnimationFrame(frame)
            targets.clear()
        }
    }
}
