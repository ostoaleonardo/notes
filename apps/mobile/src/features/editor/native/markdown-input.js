import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { LoadingOverlay } from '@/ui/layout'

import RawMarkdownDomEditor from '@notes/editor/dom/markdown-dom-editor'
import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'

import { MissingNoteDialog } from '@/shared/components/missing-note-dialog'

import { loadDomFonts } from '@/features/editor/native/hooks/use-dom-fonts'
import { loadKatexFonts } from '@/features/editor/native/hooks/use-katex-fonts'
import { useTags } from '@/features/editor/native/hooks/use-tags'
import { useStableCallback } from '@/features/editor/native/hooks/use-stable-callback'
import { useStableValue } from '@notes/editor/shared/hooks/use-stable-value'
import { useBlockIdCreator } from '@/features/editor/native/hooks/use-block-id-creator'
import { useDomValue } from '@/features/editor/native/hooks/use-dom-value'
import { useDeliveredText } from '@/features/editor/native/hooks/use-delivered-text'
import { useEditorLinkHandlers } from '@/features/editor/native/hooks/use-editor-link-handlers'
import { useEditorPreview } from '@/features/editor/native/hooks/use-editor-preview'
import { useReadIndex } from '@/features/editor/native/hooks/use-read-index'
import { useEditorTheme } from '@/features/editor/native/hooks/use-editor-theme'
import { useEmbedLookup } from '@/features/editor/native/hooks/use-embed-lookup'
import { useNoteLookup } from '@/features/editor/native/hooks/use-note-lookup'
import { useRepositorySettings } from '@/shared/hooks/use-repository-settings'

import { perfMark } from '@/features/editor/native/utils/perf-mark'
import { toggleTask, toggleTaskFrom } from '@/features/editor/native/utils/tasks'
import { buildTableLabels } from '@/features/editor/native/utils/table-labels'

import { BLOCK_ANCHOR_PREFIX } from '@notes/shared/constants/block-refs'
import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'
import { MATH_DELIMITER } from '@notes/editor/shared/constants/markdown-math'
import { PERF_MARKS_ENABLED, PERF_MARK_EDITOR_READY } from '@notes/editor/shared/constants/perf-marks'
import { WIKI_LINK_FORMATS } from '@notes/shared/constants/wiki-links'

const MarkdownDomEditor = memo(RawMarkdownDomEditor)

const NO_TITLE = {}
const NO_PROPERTIES = {}
const NO_JUMP = {}

export const MarkdownInput = ({
    id,
    mode = EDITOR_MODES.LIVE,
    onEdit,
    value,
    onChangeText,
    onHistoryChange,
    action,
    onFocus,
    onBlur,
    placeholder,
    title = NO_TITLE,
    properties = NO_PROPERTIES,
    onTagPress,
    search,
    jump = NO_JUMP,
    showBacklinks = true
}) => {
    const { field: titleField, onChange: onTitleChange, onBlur: onTitleBlur } = title
    const {
        panel: propertiesPanel,
        onToggle: onToggleProperties,
        onChange: onChangeProperty,
        onRemoveTag,
        onAddTag
    } = properties
    const { anchor, onJumpToAnchor, headingIndex, jumpNonce } = jump
    const { t } = useTranslation()
    const { tags: knownTags } = useTags()

    const hasMath = useMemo(() => !!value && value.includes(MATH_DELIMITER), [value])

    const { settings: repositorySettings } = useRepositorySettings()
    const linkFormat = repositorySettings.useMarkdownLinks
        ? WIKI_LINK_FORMATS.MARKDOWN
        : WIKI_LINK_FORMATS.WIKILINK
    const [ready, setReady] = useState(false)
    const editorRef = useRef(null)
    const metaLines = titleField?.metaLines
    const metaLinesRef = useLatestRef(metaLines)

    const onReady = useCallback(() => {
        perfMark(PERF_MARK_EDITOR_READY)
        setReady(true)
        editorRef.current?.setMetaLines(metaLinesRef.current)
    }, [metaLinesRef])

    useEffect(() => {
        if (ready) editorRef.current?.setMetaLines(metaLines)
    }, [ready, metaLines])

    const {
        linkVersion,
        onResolveLinks,
        onResolveLinkDetails,
        onSearchNotes,
        onLoadBlocks
    } = useNoteLookup(id)

    const { onResolveMedia, onResolveLocalUrls, onLoadEmbeds } = useEmbedLookup(id)
    const onCreateBlockId = useBlockIdCreator()

    const { virtual, readIndex, readDocument, readVersion } = useReadIndex({
        value,
        enabled: mode === EDITOR_MODES.READ && !anchor?.startsWith(BLOCK_ANCHOR_PREFIX)
    })
    const { readValue, backlinksHtml } = useEditorPreview({ id, mode, value, showBacklinks, virtual })
    const { onLinkPress, onImagePress, missingNote } = useEditorLinkHandlers({ id, onTagPress, onJumpToAnchor })

    const onToggleTask = useStableCallback((index, start) => {
        onChangeText(start == null ? toggleTask(value, index) : toggleTaskFrom(value, index, start))
    })

    const tableLabels = useMemo(() => buildTableLabels(t), [t])

    const dom = useMemo(() => ({
        scrollEnabled: mode === EDITOR_MODES.READ,
        showsVerticalScrollIndicator: false,
        showsHorizontalScrollIndicator: false,
        androidLayerType: 'software',
        style: { flex: 1 }
    }), [mode])

    const { theme, display } = useEditorTheme()
    const { domValue, valueNonce, onDomChange } = useDomValue(value, onChangeText)
    const deliveredValue = useDeliveredText({
        text: domValue,
        needed: !virtual || mode !== EDITOR_MODES.READ,
        scope: id
    })

    const onReadWindow = useStableCallback(async (position) => readDocument.window(position))
    const onReadHeading = useStableCallback(async (name, position) => readDocument.heading(name, position))
    const onReadFootnoteBlock = useStableCallback(async (number) => readDocument.footnoteBlock(number))
    const onLoadReadIndex = useStableCallback(async () => readIndex)

    const stableKnownTags = useStableValue(knownTags)
    const titleText = titleField?.title
    const titlePlaceholder = titleField?.titlePlaceholder

    const titleProps = useMemo(() => (
        titleText === undefined ? undefined : { title: titleText, titlePlaceholder }
    ), [titleText, titlePlaceholder])
    const stablePropertiesPanel = useStableValue(propertiesPanel)
    const stableOnTitleBlur = useStableCallback(onTitleBlur)
    const stableOnEdit = useStableCallback(onEdit)

    return (
        <>
            <View style={{ flex: 1 }}>
                <MarkdownDomEditor
                    ref={editorRef}
                    mode={mode}
                    onEdit={stableOnEdit}
                    value={deliveredValue}
                    valueNonce={valueNonce}
                    readValue={readValue}
                    onLoadReadIndex={onLoadReadIndex}
                    onReadWindow={onReadWindow}
                    onReadHeading={onReadHeading}
                    onReadFootnoteBlock={onReadFootnoteBlock}
                    readVirtual={virtual}
                    readVersion={readVersion}
                    linkVersion={linkVersion}
                    knownTags={stableKnownTags}
                    linkFormat={linkFormat}
                    tableLabels={tableLabels}
                    lineNumbers={display.lineNumbers}
                    spellcheck={display.spellcheck}
                    autocorrect={display.autocorrect}
                    tabSize={display.tabSize}
                    inlineTitle={display.inlineTitle}
                    backlinksHtml={backlinksHtml}
                    onChange={onDomChange}
                    onHistoryChange={onHistoryChange}
                    action={action}
                    onFocus={onFocus}
                    onBlur={onBlur}
                    onReady={onReady}
                    onPerfMark={PERF_MARKS_ENABLED ? perfMark : undefined}
                    onLinkPress={onLinkPress}
                    onTagPress={onTagPress}
                    onCreateBlockId={onCreateBlockId}
                    onLoadBlocks={onLoadBlocks}
                    onResolveLinks={onResolveLinks}
                    onResolveLinkDetails={onResolveLinkDetails}
                    onResolveMedia={onResolveMedia}
                    onResolveLocalUrls={onResolveLocalUrls}
                    onLoadEmbeds={onLoadEmbeds}
                    onSearchNotes={onSearchNotes}
                    onImagePress={onImagePress}
                    onToggleTask={onToggleTask}
                    placeholder={placeholder}
                    titleField={titleProps}
                    onTitleChange={onTitleChange}
                    onTitleBlur={stableOnTitleBlur}
                    propertiesPanel={stablePropertiesPanel}
                    onToggleProperties={onToggleProperties}
                    onChangeProperty={onChangeProperty}
                    onRemoveTag={onRemoveTag}
                    onAddTag={onAddTag}
                    search={search}
                    anchor={anchor}
                    headingIndex={headingIndex}
                    jumpNonce={jumpNonce}
                    theme={theme}
                    hasMath={hasMath}
                    loadFonts={loadDomFonts}
                    loadKatexFonts={loadKatexFonts}
                    dom={dom}
                />

                {!ready && <LoadingOverlay />}
            </View>

            <MissingNoteDialog
                missing={missingNote.missing}
                onDismiss={missingNote.dismiss}
                onConfirm={missingNote.create}
            />
        </>
    )
}
