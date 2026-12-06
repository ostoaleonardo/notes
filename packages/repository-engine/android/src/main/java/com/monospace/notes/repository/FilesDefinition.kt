package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import expo.modules.kotlin.modules.ModuleDefinitionBuilder

internal fun ModuleDefinitionBuilder.defineFiles(runtime: RepositoryRuntime) = with(runtime) {
    Function("entryInfo") { rootUri: String, path: String ->
        entryInfo(context, rootUri, path)
    }

    Function("writeNoteFile") { rootUri: String, folderPath: String, filename: String, text: String ->
        noteSinkFor(context, rootUri, folderPath).write(filename, text).modified.toDouble()
    }

    Function("deleteNoteFile") { rootUri: String, folderPath: String, filename: String ->
        noteSinkFor(context, rootUri, folderPath).delete(filename)
    }

    Function("createFolder") { rootUri: String, path: String ->
        repositoryFor(context, rootUri).createDir(path)
    }

    Function("deleteFolder") { rootUri: String, path: String ->
        repositoryFor(context, rootUri).removeDir(path)
    }
}

private fun entryInfo(context: Context, rootUri: String, path: String): Map<String, Any?>? {
    val segments = path.split(PATH_SEPARATOR).filter { it.isNotEmpty() }
    if (segments.isEmpty()) {
        return if (rootExists(context, rootUri)) {
            mapOf(EntryKeys.URI to rootUri, EntryKeys.IS_DIRECTORY to true)
        } else {
            null
        }
    }

    val parent = Uri.parse(documentUriOf(context, rootUri, segments.dropLast(1).joinToString(PATH_SEPARATOR)))
    val entry = findChild(context, parent, segments.last()) ?: return null

    return mapOf(
        EntryKeys.URI to entry[EntryKeys.URI],
        EntryKeys.IS_DIRECTORY to entry[EntryKeys.IS_DIRECTORY],
        EntryKeys.LAST_MODIFIED to entry[EntryKeys.LAST_MODIFIED],
        EntryKeys.SIZE to entry[EntryKeys.SIZE]
    )
}

private fun rootExists(context: Context, rootUri: String): Boolean {
    if (directNotesTarget(context, Uri.parse(rootUri)) != null) return true

    val root = Uri.parse(documentUriOf(context, rootUri, ""))
    val columns = arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID)

    return runCatching {
        context.contentResolver.query(root, columns, null, null, null)?.use { it.moveToFirst() } == true
    }.getOrDefault(false)
}
