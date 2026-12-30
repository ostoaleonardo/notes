import { useState } from 'react'

export const useStableValue = (value) => {
    const [stable, setStable] = useState(() => ({ value, json: JSON.stringify(value) }))

    if (stable.value !== value) {
        const json = JSON.stringify(value)

        if (json !== stable.json) {
            setStable({ value, json })
            return value
        }
    }

    return stable.value
}
