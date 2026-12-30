import { SETTING_KEYS } from '@/shared/constants/setting-keys'
import { STATE_FILES } from '@notes/shared/constants/repository-state'
import { defaultOf } from '@notes/shared/constants/state-schema-values'

export const EDITOR_FONT_SIZES = {
    small: 12,
    default: 13,
    large: 15,
    extra_large: 17
}

export const EDITOR_LINE_WIDTHS = {
    full: 'none',
    wide: '900px',
    narrow: '680px'
}

export const EDITOR_TAB_SIZES = {
    2: 2,
    4: 4,
    8: 8
}

const fromRepository = (field) => defaultOf(STATE_FILES.REPOSITORY, field)

export const DEFAULT_EDITOR_FONT_SIZE = fromRepository('fontSize')
export const DEFAULT_EDITOR_LINE_WIDTH = fromRepository('maxWidth')
export const DEFAULT_EDITOR_TAB_SIZE = fromRepository('tabSize')

export const EDITOR_DISPLAY_OPTIONS = [
    {
        name: 'fontSize',
        settingKey: SETTING_KEYS.EDITOR_FONT_SIZE,
        translationKey: 'settings.editor.font_size',
        options: EDITOR_FONT_SIZES,
        defaultValue: DEFAULT_EDITOR_FONT_SIZE
    },
    {
        name: 'maxWidth',
        settingKey: SETTING_KEYS.EDITOR_LINE_WIDTH,
        translationKey: 'settings.editor.line_width',
        options: EDITOR_LINE_WIDTHS,
        defaultValue: DEFAULT_EDITOR_LINE_WIDTH
    },
    {
        name: 'tabSize',
        settingKey: SETTING_KEYS.EDITOR_TAB_SIZE,
        translationKey: 'settings.editor.tab_size',
        options: EDITOR_TAB_SIZES,
        numeric: true,
        translateValues: false,
        defaultValue: DEFAULT_EDITOR_TAB_SIZE
    },
    {
        name: 'lineNumbers',
        settingKey: SETTING_KEYS.EDITOR_LINE_NUMBERS,
        translationKey: 'settings.editor.line_numbers',
        toggle: true,
        defaultValue: fromRepository('lineNumbers')
    },
    {
        name: 'spellcheck',
        settingKey: SETTING_KEYS.EDITOR_SPELLCHECK,
        translationKey: 'settings.editor.spellcheck',
        toggle: true,
        defaultValue: fromRepository('spellcheck')
    },
    {
        name: 'autocorrect',
        settingKey: SETTING_KEYS.EDITOR_AUTOCORRECT,
        translationKey: 'settings.editor.autocorrect',
        toggle: true,
        defaultValue: fromRepository('autocorrect')
    },
    {
        name: 'inlineTitle',
        settingKey: SETTING_KEYS.EDITOR_INLINE_TITLE,
        translationKey: 'settings.editor.inline_title',
        toggle: true,
        defaultValue: fromRepository('inlineTitle')
    }
]
