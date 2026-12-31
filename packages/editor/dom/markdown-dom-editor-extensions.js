import { Prec } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { autocompletion, closeBrackets } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab, redoDepth, undoDepth } from '@codemirror/commands'
import { search, searchKeymap } from '@codemirror/search'
import { codeFolding } from '@codemirror/language'
import { markdown } from '@codemirror/lang-markdown'
import { GFM } from '@lezer/markdown'

import {
    wikiLinkCompletionSource,
    blockCompletionSource,
    blockIdCreatorFacet,
    blockLoaderFacet,
    noteSearchFacet
} from './wiki-link-completion'
import { linkResolverFacet } from './link-resolution'
import { mediaResolverFacet } from './media-resolution'
import { noteEmbedRendererFacet } from './note-embed-resolution'
import { tagCompletionSource } from './tag-completion'
import { inlineTagExtensions } from './inline-tag-highlight'
import { filePressFacet } from './live-formatting/file-press'
import { fileLinkPress } from './live-formatting/wiki-links'
import { listKeymap } from './markdown-dom-list-keymap'
import { headingFoldService } from './markdown-dom-fold'
import { pasteUrlOverSelection } from './markdown-dom-paste'
import { markdownAutoPair } from './markdown-dom-auto-pair'
import { codeLanguages } from './syntax-highlighting/code-languages'
import { extensions } from '@notes/shared/syntax/note-parser'
import { rememberEmittedValue } from '@notes/editor/shared/utils/emitted-values'

const createHiddenSearchPanel = () => {
    const dom = document.createElement('div')
    dom.style.display = 'none'
    return { dom }
}

export const buildUpdateListener = ({
    onChangeRef,
    onHistoryChangeRef,
    historyRef,
    lastEmittedValueRef,
    pendingEmittedRef
}) => (
    EditorView.updateListener.of((update) => {
        if (update.docChanged) {
            const newValue = update.state.doc.toString()
            lastEmittedValueRef.current = newValue
            rememberEmittedValue(pendingEmittedRef.current, newValue)
            onChangeRef.current(newValue)
        }

        const canUndo = undoDepth(update.state) > 0
        const canRedo = redoDepth(update.state) > 0

        if (canUndo !== historyRef.current.canUndo || canRedo !== historyRef.current.canRedo) {
            historyRef.current = { canUndo, canRedo }
            onHistoryChangeRef.current?.(historyRef.current)
        }
    })
)

export const buildEditorExtensions = ({
    dynamic,
    onTagPressRef,
    onLinkPressRef,
    onCreateBlockIdRef,
    onLoadBlocksRef,
    onResolveLinksRef,
    onResolveMediaRef,
    onRenderNoteEmbedsRef,
    onSearchNotesRef,
    updateListener
}) => [
        history(),
        search({ createPanel: createHiddenSearchPanel }),
        keymap.of([
            indentWithTab,
            ...defaultKeymap,
            ...historyKeymap,
            ...searchKeymap
        ]),
        Prec.high(keymap.of(listKeymap)),
        markdown({ extensions: [GFM, ...extensions], codeLanguages }),
        inlineTagExtensions(onTagPressRef),
        fileLinkPress(onLinkPressRef),
        filePressFacet.of(onLinkPressRef),
        blockIdCreatorFacet.of(onCreateBlockIdRef),
        blockLoaderFacet.of(onLoadBlocksRef),
        linkResolverFacet.of(onResolveLinksRef),
        mediaResolverFacet.of(onResolveMediaRef),
        noteEmbedRendererFacet.of(onRenderNoteEmbedsRef),
        noteSearchFacet.of(onSearchNotesRef),
        autocompletion({ override: [wikiLinkCompletionSource, blockCompletionSource, tagCompletionSource] }),
        closeBrackets(),
        markdownAutoPair,
        codeFolding(),
        headingFoldService,
        pasteUrlOverSelection,
        EditorView.lineWrapping,
        ...dynamic,
        updateListener
    ]
