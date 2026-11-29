import { useInsertionEffect, useRef } from 'react'

export const useLatestRef = (value) => {
    const ref = useRef(value)

    useInsertionEffect(() => {
        ref.current = value
    })

    return ref
}
