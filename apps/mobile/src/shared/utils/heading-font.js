import {
    DEFAULT_HEADING_FONT,
    HEADING_FONT_FAMILIES
} from '@/shared/constants/heading-fonts'
import { HEADING_FONT_FALLBACK } from '@notes/shared/constants/theme'

export const isHeadingFontKey = (key) => key in HEADING_FONT_FAMILIES

export const resolveHeadingFontKey = (key) => (
    isHeadingFontKey(key) ? key : DEFAULT_HEADING_FONT
)

export const getHeadingFontFamily = (key) => HEADING_FONT_FAMILIES[resolveHeadingFontKey(key)]

export const toCssHeadingFamily = (fontFamily) => `${fontFamily}, ${HEADING_FONT_FALLBACK}`
