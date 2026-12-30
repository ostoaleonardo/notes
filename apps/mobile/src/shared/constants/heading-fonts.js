import { FONTS } from '@notes/shared/constants/theme'
import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const HEADING_FONT_KEYS = {
    NTYPE82: 'ntype82',
    GEIST: 'geist'
}

export const HEADING_FONT_PREVIEW = 'Aa'
export const HEADING_FONT_TRANSLATION_KEY = 'settings.general.heading_font'

export const DEFAULT_HEADING_FONT = defaultOf(STATE_FILES.APPEARANCE, 'headingFont')

export const HEADING_FONT_FAMILIES = {
    [HEADING_FONT_KEYS.NTYPE82]: FONTS.nType82Headline,
    [HEADING_FONT_KEYS.GEIST]: FONTS.geistRegular
}
