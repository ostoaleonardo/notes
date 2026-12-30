import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useLatestRef } from '@notes/shared/hooks/use-latest-ref'
import { OutgoingLinksSheet } from './outgoing-links-sheet'
import { MoveNoteSheet } from './move-note-sheet'
import { OutlineSheet } from './outline-sheet'
import { TemplatePickerSheet } from './template-picker-sheet'
import { EditorShell } from './editor-shell'
import { ExportSheet } from '@/features/editor/native/screens/dialogs/export-sheet'
import { ConfirmDialog } from '@/shared/components/confirm-dialog'
import { MarkdownInput } from '@/features/editor/native/markdown-input'

import { useMountedSheet } from '@/features/editor/native/hooks/use-mounted-sheet'
import { useEditorChrome } from '@/shared/hooks/use-editor-chrome'
import { useNoteDelete } from '@/features/editor/native/hooks/use-note-delete'
import { useNoteMove } from '@/features/editor/native/hooks/use-note-move'
import { useEditorJump } from '@/features/editor/native/hooks/use-editor-jump'
import { useNoteMode } from '@/features/editor/native/hooks/use-note-mode'
import { usePropertiesPanel } from '@/features/editor/native/hooks/use-properties-panel'
import { useTitleField } from '@/features/editor/native/hooks/use-title-field'
import { useNoteSharing } from '@/features/editor/native/hooks/use-note-sharing'
import { useNoteTemplates } from '@/features/editor/native/hooks/use-note-templates'
import { useFolders } from '@/shared/hooks/use-folders'
import { useTagSearchSeed } from '@/features/editor/native/hooks/use-tag-search-seed'
import { useVersionHistory } from '@/shared/hooks/use-version-history'
import { getVersionLocation } from '@/shared/utils/note-version-location'

import { EDITOR_MODES } from '@notes/shared/constants/editor-modes'

export const NoteEditorScreen = ({
    id,
    draft,
    onTitleBlur,
    onRestoreVersion,
    initialMode = EDITOR_MODES.READ,
    anchor,
    flush,
    busyRef,
    onMoved
}) => {
    const {
        filename,
        folderPath,
        title, setTitle,
        note, setNote,
        tags, setTags,
        properties, setProperties,
        invalidFrontmatter,
        rawFrontmatter,
        update
    } = draft
    const { t } = useTranslation()
    const { folders } = useFolders()
    const location = useMemo(
        () => getVersionLocation(folders, folderPath),
        [folders, folderPath]
    )

    const [showBacklinks, setShowBacklinks] = useState(true)
    const chrome = useEditorChrome()
    const {
        onFocus,
        onBlur,
        recentsSheet,
        searchSheet,
        action,
        search,
        onHistoryChange
    } = chrome

    const { seed: searchSeed, onOpenSearch, onTagPress } = useTagSearchSeed(searchSheet.onOpen)

    const content = useMemo(() => ({
        note,
        tags,
        properties,
        invalidFrontmatter,
        rawFrontmatter
    }), [note, tags, properties, invalidFrontmatter, rawFrontmatter])

    const {
        mode,
        onSetMode,
        editorValue,
        onEditorChange
    } = useNoteMode({ initialMode, content, update, setNote })

    const onEdit = useCallback(() => onSetMode(EDITOR_MODES.LIVE), [onSetMode])

    const {
        propertiesPanel,
        onAddTag,
        onRemoveTag,
        onChangeProperty,
        onToggleProperties
    } = usePropertiesPanel({
        tags,
        properties,
        setTags,
        setProperties,
        invalid: mode !== EDITOR_MODES.CODE && !!invalidFrontmatter
    })

    const searchField = useMemo(() => ({
        query: search.searchQuery,
        replace: search.replaceText
    }), [search.searchQuery, search.replaceText])

    const outlineSheet = useMountedSheet()
    const outgoingLinksSheet = useMountedSheet()

    const jump = useEditorJump(anchor)
    const { sheet: sharingSheet, onConfirmExport, onConfirmShare } = useNoteSharing({ id, flush })
    const noteDelete = useNoteDelete(id, busyRef)
    const noteMove = useNoteMove({ id, busyRef, flush, onMoved })

    const titleField = useTitleField({ id, title, note, mode })

    const latestContent = useLatestRef({ filename, title, content: note })

    const noteTemplates = useNoteTemplates({ latestContent, setNote })

    const onToggleShowBacklinks = useCallback(() => setShowBacklinks((prev) => !prev), [])

    const onRestore = useCallback((version) => {
        if (onRestoreVersion) {
            onRestoreVersion(version)
        } else {
            setTitle(version.title)
            setNote(version.content)
        }
    }, [onRestoreVersion, setTitle, setNote])

    const versionHistory = useVersionHistory({ location, latestContent, onRestore })

    const titleInput = useMemo(() => ({
        field: titleField,
        onChange: setTitle,
        onBlur: onTitleBlur
    }), [titleField, setTitle, onTitleBlur])

    const propertiesInput = useMemo(() => ({
        panel: propertiesPanel,
        onToggle: onToggleProperties,
        onChange: onChangeProperty,
        onRemoveTag,
        onAddTag
    }), [propertiesPanel, onToggleProperties, onChangeProperty, onRemoveTag, onAddTag])

    const actions = useMemo(() => ({
        onOpenTemplates: noteTemplates.onOpen,
        onOpenRecents: recentsSheet.onOpen,
        onOpenSearch
    }), [
        noteTemplates.onOpen,
        recentsSheet.onOpen,
        onOpenSearch
    ])

    const { onOpen: openOutline } = outlineSheet
    const { onOpen: openOutgoingLinks } = outgoingLinksSheet

    const onOpenOutline = useCallback(
        () => openOutline(latestContent.current.content),
        [openOutline, latestContent]
    )
    const onOpenOutgoingLinks = useCallback(
        () => openOutgoingLinks(latestContent.current.content),
        [openOutgoingLinks, latestContent]
    )

    const toggleProps = useMemo(() => ({
        showBacklinks,
        onOpenSharingDialog: sharingSheet.onOpen,
        onOpenDeleteDialog: noteDelete.onOpen,
        onOpenOutline,
        onOpenOutgoingLinks,
        onOpenMove: noteMove.sheet.onOpen,
        onToggleShowBacklinks
    }), [
        showBacklinks,
        sharingSheet.onOpen,
        noteDelete.onOpen,
        onOpenOutline,
        onOpenOutgoingLinks,
        noteMove.sheet.onOpen,
        onToggleShowBacklinks
    ])

    return (
        <EditorShell
            mode={mode}
            chrome={chrome}
            actions={actions}
            onSetMode={onSetMode}
            toggleProps={toggleProps}
            folderPath={folderPath}
            initialSearch={searchSeed}
            versionHistory={versionHistory}
            sheets={(
                <>
                    {outlineSheet.mounted && (
                        <OutlineSheet
                            content={outlineSheet.payload}
                            onSelect={jump.onSelectHeading}
                            onClose={outlineSheet.onClose}
                        />
                    )}

                    {outgoingLinksSheet.mounted && (
                        <OutgoingLinksSheet
                            content={outgoingLinksSheet.payload}
                            selfPath={id}
                            onClose={outgoingLinksSheet.onClose}
                        />
                    )}

                    <MoveNoteSheet
                        sheet={noteMove.sheet}
                        folderPath={folderPath}
                        onSelect={noteMove.onSelect}
                    />

                    <TemplatePickerSheet
                        sheet={noteTemplates.sheet}
                        title={title}
                        templates={noteTemplates.templates}
                        onSelect={noteTemplates.onSelect}
                        onSaveAsTemplate={noteTemplates.onSaveAsTemplate}
                    />

                    <ExportSheet
                        sheet={sharingSheet}
                        onExport={onConfirmExport}
                        onShare={onConfirmShare}
                    />

                    <ConfirmDialog
                        visible={noteDelete.visible}
                        title={t('notes.delete.title')}
                        message={t(`notes.delete.message.${noteDelete.behavior}`)}
                        confirmLabel={t('button.delete')}
                        onDismiss={noteDelete.onClose}
                        onConfirm={noteDelete.onConfirm}
                    />
                </>
            )}
        >
            <MarkdownInput
                id={id}
                mode={mode}
                onEdit={onEdit}
                title={titleInput}
                properties={propertiesInput}
                onTagPress={onTagPress}
                search={searchField}
                value={editorValue}
                onChangeText={onEditorChange}
                onHistoryChange={onHistoryChange}
                onBlur={onBlur}
                onFocus={onFocus}
                placeholder={t('placeholder.note')}
                action={action}
                jump={jump}
                showBacklinks={showBacklinks}
            />
        </EditorShell>
    )
}
