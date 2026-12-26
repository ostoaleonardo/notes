const same = (a, b) => {
    if (a === b) return true
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false

    const keys = Object.keys(a)

    return keys.length === Object.keys(b).length && keys.every((key) => same(a[key], b[key]))
}

export const sameReadIndex = (a, b) => !!a && !!b && same(a, b)
