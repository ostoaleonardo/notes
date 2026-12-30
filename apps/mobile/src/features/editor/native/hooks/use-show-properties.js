import { useCallback } from 'react'

import { useSetting } from '@/shared/hooks/use-setting'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export function useShowProperties() {
    const [propertiesVisible, setPropertiesVisible] = useSetting(SETTING_KEYS.SHOW_NOTE_PROPERTIES)

    const onToggleProperties = useCallback(() => {
        setPropertiesVisible(!propertiesVisible)
    }, [propertiesVisible, setPropertiesVisible])

    return { propertiesVisible, onToggleProperties }
}
