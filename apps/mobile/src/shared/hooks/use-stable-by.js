import { useState } from 'react'

export const useStableBy = (value, isEqual) => {
    const [stable, setStable] = useState(value)

    if (stable !== value && !isEqual(stable, value)) {
        setStable(value)
        return value
    }

    return stable
}
