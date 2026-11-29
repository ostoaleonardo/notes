import { useStableBy } from './use-stable-by'

const areMapsEqual = (a, b) => {
    if (a.size !== b.size) return false

    for (const [key, value] of a) {
        if (b.get(key) !== value) return false
    }

    return true
}

export const useStableMap = (map) => useStableBy(map, areMapsEqual)
