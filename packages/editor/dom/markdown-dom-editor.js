'use dom'

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useDOMImperativeHandle } from 'expo/dom'
import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

import { katexCss } from './markdown-dom-katex-css'
import { TitleSection } from './markdown-dom-widgets'
import { buildPreviewCss } from '../shared/markdown-dom-preview-css'
import { createReadRenderer, parseReadMarkdown } from '../shared/markdown-dom-render-html'
import { useChunkedPreview } from './hooks/use-chunked-preview'
import { useRemoteReadIndex } from './hooks/use-remote-read-index'
import { useVirtualRead } from './hooks/use-virtual-read'
import { useReadContext } from './hooks/use-read-context'
import { PERF_MARK_READ_COMPLETE, PERF_MARK_READ_PAINTED } from '@notes/editor/shared/constants/perf-marks'
import { linksReset } from './link-resolution'
import { renderNoteEmbeds } from './note-embed-resolution'
import { useCodeLanguages } from './hooks/use-code-languages'
import { runAction } from './markdown-dom-commands'
import { buildEditorExtensions, buildUpdateListener } from './markdown-dom-editor-extensions'
import { shouldApplyExternalValue } from './markdown-dom-external-value'
import { useEditorCompartments } from './hooks/use-editor-compartments'
import { useEditorFonts } from './hooks/use-editor-fonts'
import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { useEditorSearch } from './hooks/use-editor-search'
import { usePdfEmbeds } from './hooks/use-pdf-embeds'
import { usePreviewClicks } from './hooks/use-preview-clicks'
import { lockFormSubmission } from './utils/lock-form-submission'
import { highlight, scrollToEditorTarget, scrollToPreviewTarget } from './markdown-dom-anchor-target'
import { findFootnoteElement, parseFootnoteLink } from './footnote-target'

import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'
import { TEST_IDS } from '@notes/shared/constants/test-ids'

const NO_META_LINES = []

export default function MarkdownDomEditor({
    ref,
    mode,
    onEdit,
    value,
    valueNonce,
    readValue,
    readVirtual,
    readVersion,
    linkVersion,
    knownTags,
    linkFormat,
    tableLabels,
    lineNumbers,
    spellcheck,
    autocorrect,
    tabSize,
    inlineTitle,
    backlinksHtml,
    onChange,
    onHistoryChange,
    action,
    onFocus,
    onBlur,
    onReady,
    onPerfMark,
    onLinkPress,
    onTagPress,
    onCreateBlockId,
    onLoadBlocks,
    onLoadReadIndex,
    onReadWindow,
    onReadHeading,
    onReadFootnoteBlock,
    onResolveLinks,
    onResolveLinkDetails,
    onResolveMedia,
    onResolveLocalUrls,
    onLoadEmbeds,
    onSearchNotes,
    onImagePress,
    onToggleTask,
    theme,
    hasMath,
    loadFonts,
    loadKatexFonts,
    placeholder = '',
    titleField,
    onTitleChange,
    onTitleBlur,
    propertiesPanel,
    onToggleProperties,
    onChangeProperty,
    onRemoveTag,
    onAddTag,
    search,
    anchor,
    headingIndex,
    jumpNonce
}) {
    const { query: searchQuery, replace: replaceText } = search || {}
    const themeKey = JSON.stringify(theme)
    const stableTheme = useMemo(() => JSON.parse(themeKey), [themeKey])

    const { fontsReady, fontsCss } = useEditorFonts({ loadFonts, loadKatexFonts, hasMath })

    const containerRef = useRef(null)
    const previewRef = useRef(null)
    const viewRef = useRef(null)

    const onChangeRef = useLatestRef(onChange)
    const onHistoryChangeRef = useLatestRef(onHistoryChange)
    const onFocusRef = useLatestRef(onFocus)
    const onBlurRef = useLatestRef(onBlur)
    const onReadyRef = useLatestRef(onReady)
    const onTagPressRef = useLatestRef(onTagPress)
    const onLinkPressRef = useLatestRef(onLinkPress)
    const onCreateBlockIdRef = useLatestRef(onCreateBlockId)
    const onLoadBlocksRef = useLatestRef(onLoadBlocks)
    const onResolveLinksRef = useLatestRef(onResolveLinks)
    const onResolveMediaRef = useLatestRef(onResolveMedia)
    const onSearchNotesRef = useLatestRef(onSearchNotes)

    const readServices = useMemo(() => ({
        resolveLinks: onResolveLinkDetails,
        resolveMedia: onResolveMedia,
        resolveLocalUrls: onResolveLocalUrls,
        loadEmbeds: onLoadEmbeds
    }), [onResolveLinkDetails, onResolveMedia, onResolveLocalUrls, onLoadEmbeds])
    const onRenderNoteEmbedsRef = useLatestRef((targets) => renderNoteEmbeds(targets, readServices))

    const [metaLines, setMetaLines] = useState(NO_META_LINES)
    useDOMImperativeHandle(ref, () => ({ setMetaLines }), [])

    const [addPropertyRequest, setAddPropertyRequest] = useState(0)
    const onAddProperty = useCallback(() => setAddPropertyRequest((count) => count + 1), [])
    const onAddPropertyRef = useLatestRef(onAddProperty)

    const historyRef = useRef({ canUndo: false, canRedo: false })
    const lastEmittedValueRef = useRef(value)
    const pendingEmittedRef = useRef(new Set())

    const dynamicExtensions = useEditorCompartments(viewRef, {
        mode,
        knownTags,
        linkFormat,
        tableLabels,
        lineNumbers,
        spellcheck,
        autocorrect,
        tabSize,
        placeholder,
        stableTheme,
        onAddPropertyRef
    })

    const initEditor = useEffectEvent(() => {
        document.documentElement.style.height = '100%'
        document.body.style.height = '100%'
        document.body.style.margin = '0'

        const root = document.getElementById('root')
        if (root) root.style.height = '100%'

        const state = EditorState.create({
            doc: value || '',
            extensions: buildEditorExtensions({
                dynamic: dynamicExtensions,
                onTagPressRef,
                onLinkPressRef,
                onCreateBlockIdRef,
                onLoadBlocksRef,
                onResolveLinksRef,
                onResolveMediaRef,
                onRenderNoteEmbedsRef,
                onSearchNotesRef,
                updateListener: buildUpdateListener({
                    onChangeRef,
                    onHistoryChangeRef,
                    historyRef,
                    lastEmittedValueRef,
                    pendingEmittedRef
                })
            })
        })

        lastEmittedValueRef.current = value

        const view = new EditorView({ state, parent: containerRef.current })

        const handleFocus = () => {
            onFocusRef.current?.()
        }

        const handleBlur = () => {
            onBlurRef.current?.()
        }

        view.dom.addEventListener('focus', handleFocus, true)
        view.dom.addEventListener('blur', handleBlur, true)

        viewRef.current = view
        requestAnimationFrame(() => onReadyRef.current?.())

        return () => {
            view.dom.removeEventListener('focus', handleFocus, true)
            view.dom.removeEventListener('blur', handleBlur, true)
            view.destroy()
        }
    })

    const wantsEditor = mode !== EDITOR_MODES.READ || !readVirtual
    const [editorNeeded, setEditorNeeded] = useState(wantsEditor)

    if (wantsEditor && !editorNeeded) setEditorNeeded(true)

    useEffect(() => {
        if (editorNeeded) return initEditor()

        const frame = requestAnimationFrame(() => onReadyRef.current?.())

        return () => cancelAnimationFrame(frame)
    }, [editorNeeded, onReadyRef])
    useEffect(lockFormSubmission, [])

    const linkVersionRef = useRef(linkVersion)

    useEffect(() => {
        if (linkVersionRef.current === linkVersion) return

        linkVersionRef.current = linkVersion
        viewRef.current?.dispatch({ effects: linksReset.of(null) })
    }, [linkVersion])

    useEffect(() => {
        const view = viewRef.current
        if (!view) return

        if (value === lastEmittedValueRef.current) {
            pendingEmittedRef.current.clear()
            return
        }

        const docValue = view.state.doc.toString()
        const shouldApply = shouldApplyExternalValue({
            value,
            docValue,
            lastEmitted: lastEmittedValueRef.current,
            pendingEmitted: pendingEmittedRef.current
        })

        if (!shouldApply) return

        const newValue = value || ''
        lastEmittedValueRef.current = value

        view.dispatch({
            changes: { from: 0, to: view.state.doc.length, insert: newValue },
            selection: { anchor: Math.min(view.state.selection.main.head, newValue.length) }
        })
    }, [value, valueNonce])

    const runPendingAction = useEffectEvent(() => {
        const view = viewRef.current
        if (!view || !action.action) return
        runAction(view, action.action, action.payload)
        requestAnimationFrame(() => view.focus())
    })

    useEffect(() => {
        runPendingAction()
    }, [action.nonce])

    useEditorSearch(viewRef, searchQuery, replaceText)

    const isReading = mode === EDITOR_MODES.READ
    const languagesReady = useCodeLanguages(isReading ? readValue : '')
    const parsed = useMemo(
        () => (isReading && languagesReady ? parseReadMarkdown(readValue) : null),
        [isReading, languagesReady, readValue]
    )
    const readContext = useReadContext(parsed, readServices, linkVersion)
    const reader = useMemo(
        () => (parsed && readContext ? createReadRenderer(parsed, readContext) : null),
        [parsed, readContext]
    )

    const onPerfMarkRef = useLatestRef(onPerfMark)
    const onReadComplete = useCallback(() => onPerfMarkRef.current?.(PERF_MARK_READ_COMPLETE), [onPerfMarkRef])
    const { firstHtml: html, flushAll } = useChunkedPreview({ previewRef, reader, backlinksHtml, onComplete: onReadComplete })
    const onVirtualRender = useCallback(() => {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => onPerfMarkRef.current?.(PERF_MARK_READ_PAINTED))
        })
    }, [onPerfMarkRef])

    const readIndex = useRemoteReadIndex({
        enabled: isReading && !!readVirtual,
        version: readVersion,
        load: onLoadReadIndex
    })

    const { revealFootnote } = useVirtualRead({
        previewRef,
        readIndex,
        readWindow: onReadWindow,
        readHeading: onReadHeading,
        readFootnoteBlock: onReadFootnoteBlock,
        target: { anchor, headingIndex, jumpNonce },
        services: readServices,
        linkVersion,
        readVersion,
        backlinksHtml,
        onFirstRender: onVirtualRender
    })

    const onFootnotePress = useCallback((hash) => {
        const link = parseFootnoteLink(hash)
        const found = link && findFootnoteElement(previewRef.current, link)

        if (found) highlight(found)
        else revealFootnote(hash)
    }, [revealFootnote])

    usePreviewClicks(previewRef, { onLinkPress, onFootnotePress, onImagePress, onToggleTask, onEdit })

    usePdfEmbeds(previewRef, html)

    useEffect(() => {
        if (!html || !onPerfMarkRef.current) return

        requestAnimationFrame(() => {
            requestAnimationFrame(() => onPerfMarkRef.current?.(PERF_MARK_READ_PAINTED))
        })
    }, [html, onPerfMarkRef])

    const scrollToTarget = useEffectEvent(() => {
        if ((!anchor && headingIndex == null) || !fontsReady) return

        const target = { anchor, headingIndex }

        if (mode === EDITOR_MODES.READ) {
            if (readIndex) return

            flushAll()
            scrollToPreviewTarget(previewRef.current, target)
        }
        else if (viewRef.current) scrollToEditorTarget(viewRef.current, target)
    })

    useEffect(() => {
        scrollToTarget()
    }, [anchor, headingIndex, jumpNonce, html, fontsReady, readIndex])

    const previewCss = useMemo(() => buildPreviewCss(stableTheme), [stableTheme])

    return (
        <div
            style={{
                height: '100%',
                width: '100%',
                display: 'flex',
                overflowX: 'hidden',
                overflowY: 'auto',
                flexDirection: 'column',
                maxWidth: stableTheme.layout?.maxWidth,
                margin: '0 auto',
                opacity: fontsReady ? 1 : 0,
                transition: 'opacity 120ms ease'
            }}
        >
            <style>
                {fontsCss}
                {katexCss}
                {previewCss}
            </style>

            <TitleSection
                {...titleField}
                metaLines={metaLines}
                showTitle={inlineTitle}
                onTitleChange={onTitleChange}
                onTitleBlur={onTitleBlur}
                propertiesPanel={mode === EDITOR_MODES.CODE ? undefined : propertiesPanel}
                onToggleProperties={onToggleProperties}
                addPropertyRequest={addPropertyRequest}
                onChangeProperty={onChangeProperty}
                onRemoveTag={onRemoveTag}
                onAddTag={onAddTag}
                onTagPress={onTagPress}
                theme={stableTheme}
            />

            <div
                ref={containerRef}
                style={{
                    flex: '1 0 auto',
                    display: mode === EDITOR_MODES.READ ? 'none' : 'flex'
                }}
            />

            <div
                id={TEST_IDS.EDITOR_PREVIEW}
                ref={previewRef}
                className='markdown-preview'
                style={{ display: mode === EDITOR_MODES.READ ? 'block' : 'none' }}
                dangerouslySetInnerHTML={{ __html: html }}
            />

            <div style={{ flexShrink: 0, height: stableTheme.layout?.bottomInset ?? 0 }} />
        </div>
    )
}
