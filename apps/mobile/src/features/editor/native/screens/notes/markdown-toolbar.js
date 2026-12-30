import { memo, useCallback, useState } from 'react'
import { StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { FadeInRight, FadeOutRight } from 'react-native-reanimated'

import { AnimatedView } from '@/ui/animated/animated-view'
import { Scroll } from '@/ui/animated/scroll'
import { VerticalDivider } from '@/ui/divider/vertical-divider'
import { ToolbarSurface } from '@/ui/toolbar-surface'
import { IconButton } from '@/ui/button/icon-button'

import { MarkdownGroupSheet } from './markdown-group-sheet'

import { useBottomSheet } from '@/shared/hooks/use-bottom-sheet'

import { CalendarClock } from '@/icons/calendar-clock'
import { DataObject } from '@/icons/data-object'
import { NoteStack } from '@/icons/note-stack'
import { Redo } from '@/icons/redo'
import { Search } from '@/icons/search'
import { Shapes } from '@/icons/shapes'
import { Undo } from '@/icons/undo'

import { MARKDOWN_CONTROLS, MARKDOWN_GROUPS } from '@/features/editor/native/constants/markdown-controls'
import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'
import { TEMPLATE_SCOPE, TOOLBAR_BUTTON_KEYS } from '@/shared/constants/toolbar'
import { DIVIDER, SPACING } from '@notes/shared/constants/theme'
import { TEST_IDS } from '@notes/shared/constants/test-ids'
import { MARKDOWN_ACTIONS } from '@notes/shared/constants/markdown-actions'

export const MarkdownToolbar = memo(({
    mode,
    isFocused,
    scope,
    onRunAction,
    actions,
    canUndo,
    canRedo
}) => {
    const { t } = useTranslation()
    const groupSheet = useBottomSheet()
    const [group, setGroup] = useState(null)
    const { onOpen: openGroup, onClose: closeGroup } = groupSheet

    const onOpenGroup = useCallback((key) => {
        setGroup(key)
        openGroup()
    }, [openGroup])

    const onSelectGroupItem = useCallback((action) => {
        closeGroup()
        onRunAction(action)
    }, [closeGroup, onRunAction])

    const formatting = mode !== EDITOR_MODES.READ && isFocused

    const tokensButton = actions?.onOpenTokens && {
        key: TOOLBAR_BUTTON_KEYS.TOKENS,
        label: 'format_tokens.button',
        icon: CalendarClock,
        onPress: actions.onOpenTokens
    }

    const variablesButton = actions?.onOpenVariables && {
        key: TOOLBAR_BUTTON_KEYS.VARIABLES,
        label: 'templates.variables',
        icon: DataObject,
        onPress: actions.onOpenVariables
    }

    const templateButtons = [variablesButton, tokensButton].filter(Boolean)

    const idleButtons = [
        ...templateButtons,
        {
            key: TOOLBAR_BUTTON_KEYS.UNDO,
            label: 'button.undo',
            icon: Undo,
            disabled: !canUndo,
            onPress: () => onRunAction(MARKDOWN_ACTIONS.UNDO)
        },
        {
            key: TOOLBAR_BUTTON_KEYS.REDO,
            label: 'button.redo',
            icon: Redo,
            disabled: !canRedo,
            onPress: () => onRunAction(MARKDOWN_ACTIONS.REDO)
        },
        {
            key: TOOLBAR_BUTTON_KEYS.SEARCH,
            label: 'drawer.search',
            icon: Search,
            onPress: actions?.onOpenSearch
        },
        {
            key: TOOLBAR_BUTTON_KEYS.RECENT,
            label: 'search.recent',
            icon: NoteStack,
            onPress: actions?.onOpenRecents
        },
        scope !== TEMPLATE_SCOPE && {
            key: TOOLBAR_BUTTON_KEYS.TEMPLATES,
            label: 'title.templates',
            icon: Shapes,
            onPress: actions?.onOpenTemplates
        }
    ].filter(Boolean)

    const renderButton = ({
        key, label, icon: Icon, onPress, disabled
    }) => (
        <IconButton
            key={key}
            style={styles.button}
            icon={Icon}
            label={t(label)}
            testID={TEST_IDS.TOOLBAR_PREFIX + key}
            disabled={disabled}
            onPress={onPress}
        />
    )

    return (
        <ToolbarSurface>
            <Scroll
                key={formatting ? 'formatting' : 'idle'}
                horizontal
                style={styles.scroll}
                overScrollMode='never'
                keyboardShouldPersistTaps='always'
                contentContainerStyle={styles.scrollContent}
            >
                {formatting && (
                    <AnimatedView
                        entering={FadeInRight}
                        exiting={FadeOutRight}
                        style={styles.row}
                    >
                        {templateButtons.map(renderButton)}
                        {MARKDOWN_CONTROLS.map(({ action, group: groupKey, Icon, divider }, index) => {
                            if (divider) {
                                return (
                                    <VerticalDivider
                                        key={index}
                                        length={DIVIDER.length}
                                        style={styles.divider}
                                    />
                                )
                            }

                            if (groupKey) {
                                return renderButton({
                                    key: groupKey,
                                    label: `markdown_group.${groupKey}`,
                                    icon: MARKDOWN_GROUPS[groupKey].Icon,
                                    onPress: () => onOpenGroup(groupKey)
                                })
                            }

                            return renderButton({
                                key: action,
                                label: `markdown_action.${action}`,
                                icon: Icon,
                                onPress: () => onRunAction(action)
                            })
                        })}
                    </AnimatedView>
                )}

                {!formatting && (
                    <AnimatedView
                        entering={FadeInRight}
                        exiting={FadeOutRight}
                        style={styles.row}
                    >
                        {idleButtons.map(renderButton)}
                    </AnimatedView>
                )}
            </Scroll>

            <MarkdownGroupSheet
                sheet={groupSheet}
                group={group}
                onSelect={onSelectGroupItem}
            />
        </ToolbarSurface>
    )
})

const styles = StyleSheet.create({
    button: {
        margin: SPACING.xxxs
    },
    scroll: {
        flexGrow: 0
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center'
    },
    scrollContent: {
        alignItems: 'center',
        justifyContent: 'center'
    },
    divider: {
        marginHorizontal: SPACING.xxs
    }
})
