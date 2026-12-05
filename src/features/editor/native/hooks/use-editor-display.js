import { useMemo } from 'react'

import { useSettings } from '@/shared/hooks/use-settings'

import { EDITOR_DISPLAY_OPTIONS } from '@/shared/constants/editor-display'

const resolveDisplay = (values) => Object.fromEntries(
    EDITOR_DISPLAY_OPTIONS.map(({ name, settingKey, options }) => [
        name,
        options ? options[values[settingKey]] : values[settingKey]
    ])
)

export function useEditorDisplay() {
    const { values } = useSettings()

    return useMemo(() => resolveDisplay(values), [values])
}
