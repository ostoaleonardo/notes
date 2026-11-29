import { useState } from 'react'

export function useCreateDialogInput(visible) {
    const [value, setValue] = useState('')
    const [shownVisible, setShownVisible] = useState(visible)

    if (visible !== shownVisible) {
        setShownVisible(visible)
        if (visible) setValue('')
    }

    const disabled = !value || !value.trim()

    return [value, setValue, disabled]
}

export function useEditDialogInput(key, getInitialValue) {
    const [loadedKey, setLoadedKey] = useState(key)
    const [placeholder, setPlaceholder] = useState(() => getInitialValue(key) || '')
    const [value, setValue] = useState(placeholder)

    if (key !== loadedKey) {
        const initial = getInitialValue(key) || ''

        setLoadedKey(key)
        setPlaceholder(initial)
        setValue(initial)
    }

    const disabled = !value || !value.trim() || value.trim() === placeholder

    return [value, setValue, placeholder, disabled]
}
