import { ICON_SIZE, RADIUS, SIZE, SPACING } from './theme'

export const TREE_ROW = {
    minHeight: SIZE.sm,
    slotSize: SIZE.xs
}

export const GRID_ITEM = {
    height: SIZE.lg,
    gap: SPACING.md,
    padding: SPACING.md,
    iconSize: ICON_SIZE.xl,
    selectedRadius: RADIUS.lg
}

export const BUTTON = {
    size: SIZE.md,
    groupGap: SPACING.xxxs
}

export const BUTTON_PADDING = {
    start: SPACING.md,
    top: SPACING.sm,
    end: SPACING.md,
    bottom: SPACING.sm
}

export const CONTROL_SIZE = {
    small: SIZE.sm,
    touch: SIZE.lg
}

export const CONTROL_TOUCH_INSET = (CONTROL_SIZE.touch - CONTROL_SIZE.small) / 2

export const HIT_SLOP = {
    icon: SPACING.md,
    control: {
        top: CONTROL_TOUCH_INSET,
        bottom: CONTROL_TOUCH_INSET
    }
}

export const ICON_BUTTON = {
    appBar: { box: SIZE.lg, tooltip: false },
    noTooltip: { tooltip: false },
    drawer: { icon: ICON_SIZE.xl },
    remove: { tooltip: false, icon: ICON_SIZE.md, box: SIZE.xs }
}

export const SEGMENT_RADIUS = {
    outer: RADIUS.xl,
    inner: RADIUS.md
}

export const SPLIT_TRIGGER_RADIUS = {
    inner: RADIUS.xs,
    outer: BUTTON.size / 2,
    open: RADIUS.xl
}

export const ICON_TOGGLE = {
    iconSize: ICON_SIZE.lg,
    iconSizeWithLabel: ICON_SIZE.md,
    labelPaddingHorizontal: SPACING.lg,
    labelPaddingTotal: SPACING.lg * 2,
    chipPaddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    measureOffset: 1000,
    expandDuration: 150
}

const FILLED_INPUT_MIN_HEIGHT = SIZE.xl

export const FILLED_INPUT = {
    minHeight: FILLED_INPUT_MIN_HEIGHT,
    matchContents: { vertical: true },
    hostStyle: { width: '100%', minHeight: FILLED_INPUT_MIN_HEIGHT },
    keyboardOptions: { capitalization: 'sentences' }
}

export const CODE_INPUT_KEYBOARD = {
    capitalization: 'none',
    autoCorrectEnabled: false
}

export const LIST_WINDOW = {
    initial: 12,
    batch: 8,
    window: 5,
    pageSize: 30,
    endThreshold: 0.5
}

export const MENU_ALIGN = {
    START: 'start',
    END: 'end'
}

export const COMPOSE_LIST_ITEM = {
    matchContents: { vertical: true },
    hostStyle: { width: '100%', minHeight: SIZE.xl },
    textPadding: 13,
    actionArea: SIZE.sm
}

export const COMPOSE_DIVIDER = {
    matchContents: { vertical: true },
    hostStyle: { width: '100%' }
}

export const SNACKBAR = {
    matchContents: { vertical: true }
}

export const DIALOG = {
    properties: { usePlatformDefaultWidth: false },
    matchContents: { vertical: true },
    hostStyle: { position: 'absolute', width: '100%' }
}

export const PLAIN_INPUT = {
    matchContents: { vertical: true },
    hostStyle: { width: '100%' },
    keyboardOptions: { capitalization: 'sentences' }
}

export const SLIDER = {
    matchContents: { vertical: true },
    hostStyle: { width: '100%' }
}

export const SHEET = {
    topPadding: SIZE.xxl,
    emptyHeight: 192,
    snapPoints: {
        tall: ['50%', '95%'],
        search: ['90%']
    }
}

export const PROGRESS_BAR = {
    indeterminateDuration: 1200,
    indeterminateWidth: 0.4
}
