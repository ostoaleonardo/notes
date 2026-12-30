const taken = new Set()

export const takeOnce = (step) => {
    if (taken.has(step)) return false

    taken.add(step)
    return true
}
