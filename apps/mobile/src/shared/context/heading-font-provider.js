import { useMemo } from 'react'

import { HeadingFontContext } from './heading-font-context'
import { HeadingFamilyContext } from '@/ui/context/heading-family-context'

import { useSetting } from '@/shared/hooks/use-setting'
import { getHeadingFontFamily } from '@/shared/utils/heading-font'

import { SETTING_KEYS } from '@/shared/constants/setting-keys'

export const HeadingFontProvider = ({ children }) => {
    const [fontKey, setFontKey] = useSetting(SETTING_KEYS.HEADING_FONT)

    const value = useMemo(() => ({
        fontKey,
        fontFamily: getHeadingFontFamily(fontKey),
        setFontKey
    }), [fontKey, setFontKey])

    return (
        <HeadingFontContext.Provider value={value}>
            <HeadingFamilyContext.Provider value={value.fontFamily}>
                {children}
            </HeadingFamilyContext.Provider>
        </HeadingFontContext.Provider>
    )
}
