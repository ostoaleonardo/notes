import { HTML_IMAGE_OPENING, MARKDOWN_IMAGE_OPENING } from '@notes/shared/constants/embeds'
import { WIKI_LINK_OPENING } from '@notes/shared/constants/wiki-links'

export const TABLE_CLASSES = {
    WRAP: 'cm-table-wrap',
    SCROLL: 'cm-table-scroll',
    TABLE: 'cm-table',
    CELL: 'cm-table-cell',
    GRIP: 'cm-table-grip',
    ROW_GRIP: 'cm-table-row-grip',
    COL_GRIP: 'cm-table-col-grip',
    ADD: 'cm-table-add',
    ADD_ROW: 'cm-table-add-row',
    ADD_COL: 'cm-table-add-col',
    MENU: 'cm-table-menu',
    MENU_ITEM: 'cm-table-menu-item',
    MENU_LABEL: 'cm-table-menu-label',
    MENU_GROUP: 'cm-table-menu-group',
    DROP: 'cm-table-drop',
    HIGHLIGHT: 'cm-table-highlight',
    DISABLED: 'cm-table-disabled',
    HIDDEN: 'cm-table-hidden'
}

export const TABLE_MENU_ICON_SIZE = 18
export const TABLE_GUTTER = 22
export const TABLE_BLEED = 16
export const PREVIEW_TABLE_SCROLL_CLASS = 'table-scroll'
export const TABLE_SCROLL_END_TOLERANCE = 2
export const TABLE_MENU_MIN_WIDTH = 180
export const TABLE_DRAG_THRESHOLD = 8
export const TABLE_HOLD_DELAY = 450
export const TABLE_DROP_THICKNESS = 2

export const TABLE_CELL_MIN_WIDTH = 96
export const TABLE_CELL_MAX_WIDTH = 320
export const PREVIEW_TABLE_OPEN_TEMPLATE = '<div class="{className}">{table}'
export const PREVIEW_TABLE_CLOSE_TEMPLATE = '{table}</div>'

export const NO_CELL_REFERENCES = { mediaMap: new Map(), resolvedLinks: new Map() }
export const CELL_REFERENCE_OPENINGS = [WIKI_LINK_OPENING, MARKDOWN_IMAGE_OPENING, HTML_IMAGE_OPENING]
