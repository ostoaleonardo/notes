package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import uniffi.engine.DecomposeReport
import uniffi.engine.FileStamp
import uniffi.engine.FsNoteSink
import uniffi.engine.MergeReport
import uniffi.engine.MoveReport
import uniffi.engine.NotePartsRecord
import uniffi.engine.NoteSink
import uniffi.engine.SaveReport

private class ProviderNoteSink(private val context: Context, private val directory: Uri) : NoteSink {
    override fun stat(filename: String): FileStamp? = findChild(context, directory, filename)?.let(::stampOf)

    override fun write(filename: String, text: String): FileStamp {
        val bytes = text.toByteArray(Charsets.UTF_8)

        repeat(WRITE_ATTEMPTS) {
            val target = childUri(filename) ?: createChild(filename)

            context.contentResolver.openOutputStream(target, WRITE_TRUNCATE_MODE)?.use { it.write(bytes) }

            stat(filename)?.takeIf { it.size == bytes.size.toLong() }?.let { return it }
        }

        throw java.io.IOException("write verification failed for $filename")
    }

    override fun delete(filename: String) {
        childUri(filename)?.let { runCatching { DocumentsContract.deleteDocument(context.contentResolver, it) } }
    }

    private fun childUri(filename: String): Uri? =
        findChild(context, directory, filename)?.let { Uri.parse(it[EntryKeys.URI] as String) }

    private fun createChild(filename: String): Uri {
        val parent = DocumentsContract.buildDocumentUriUsingTree(directory, documentIdOf(context, directory))

        return DocumentsContract.createDocument(context.contentResolver, parent, MARKDOWN_MIME_TYPE, filename)
            ?: throw java.io.IOException("cannot create $filename")
    }

    private fun stampOf(entry: Map<String, Any?>) = FileStamp(
        (entry[EntryKeys.LAST_MODIFIED] as Double?)?.toLong() ?: 0L,
        (entry[EntryKeys.SIZE] as Double?)?.toLong() ?: 0L
    )
}

internal fun noteSinkFor(context: Context, rootUri: String, folderPath: String): NoteSink {
    val uri = Uri.parse(documentUriOf(context, rootUri, folderPath))

    return directNotesTarget(context, uri)?.let { FsNoteSink(it.path) } ?: ProviderNoteSink(context, uri)
}

internal fun saveReportToMap(report: SaveReport): Map<String, Any> = when (report) {
    is SaveReport.Saved -> mapOf(
        SaveKeys.STATUS to SaveKeys.SAVED,
        SaveKeys.MODIFIED to report.stamp.modified,
        SaveKeys.SIZE to report.stamp.size
    )

    is SaveReport.Conflict -> mapOf(SaveKeys.STATUS to SaveKeys.CONFLICT, SaveKeys.DISK_MODIFIED to report.diskModified)

    is SaveReport.Missing -> mapOf(SaveKeys.STATUS to SaveKeys.MISSING)

    is SaveReport.Failed -> mapOf(SaveKeys.STATUS to SaveKeys.FAILED)
}

@Suppress("UNCHECKED_CAST")
internal fun notePartsOf(map: Map<String, Any?>) = NotePartsRecord(
    map[DecomposedKeys.BODY] as String,
    map[DecomposedKeys.TAGS] as List<String>,
    map[DecomposedKeys.PROPERTIES_JSON] as String,
    map[DecomposedKeys.RAW_FRONTMATTER] as String?,
    map[DecomposedKeys.INVALID_FRONTMATTER] as String?
)

internal fun mergeReportToMap(report: MergeReport): Map<String, Any?> = mapOf(
    DecomposedKeys.BODY to report.parts.body,
    DecomposedKeys.TAGS to report.parts.tags,
    DecomposedKeys.PROPERTIES_JSON to report.parts.propertiesJson,
    DecomposedKeys.RAW_FRONTMATTER to report.parts.rawFrontmatter,
    DecomposedKeys.INVALID_FRONTMATTER to report.parts.invalidFrontmatter,
    MergeKeys.LOST_TEXT to report.lostText
)

internal fun decomposeNoteToMap(parts: DecomposeReport): Map<String, Any?> = mapOf(
    DecomposedKeys.BODY to parts.body,
    DecomposedKeys.TAGS to parts.tags,
    DecomposedKeys.PROPERTIES_JSON to parts.propertiesJson,
    DecomposedKeys.INVALID_FRONTMATTER to parts.invalidFrontmatter,
    DecomposedKeys.RAW_FRONTMATTER to parts.rawFrontmatter
)

internal fun moveReportToMap(report: MoveReport): Map<String, Any> = when (report) {
    is MoveReport.Moved -> mapOf(
        MoveKeys.STATUS to MoveKeys.MOVED,
        MoveKeys.MODIFIED to report.stamp.modified,
        MoveKeys.SIZE to report.stamp.size
    )

    is MoveReport.TargetExists -> mapOf(MoveKeys.STATUS to MoveKeys.TARGET_EXISTS)

    is MoveReport.SourceMissing -> mapOf(MoveKeys.STATUS to MoveKeys.SOURCE_MISSING)
}
