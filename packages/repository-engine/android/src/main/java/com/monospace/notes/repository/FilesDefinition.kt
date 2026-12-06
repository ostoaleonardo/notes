package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract
import android.webkit.MimeTypeMap
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import java.io.IOException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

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

    AsyncFunction("copyFileIntoFolder") Coroutine { sourceUri: String, rootUri: String, folderPath: String, filename: String ->
        withContext(Dispatchers.IO) { copyIntoFolder(context, sourceUri, rootUri, folderPath, filename) }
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

private fun copyIntoFolder(
    context: Context,
    sourceUri: String,
    rootUri: String,
    folderPath: String,
    filename: String
): Map<String, Any?> {
    repositoryFor(context, rootUri).createDir(folderPath)

    val resolver = context.contentResolver
    val source = Uri.parse(sourceUri)
    val parent = Uri.parse(documentUriOf(context, rootUri, folderPath))
    val extension = filename.substringAfterLast('.', "").lowercase()
    val mime = resolver.getType(source)
        ?: MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
        ?: DEFAULT_ATTACHMENT_MIME_TYPE

    val target = DocumentsContract.createDocument(resolver, parent, mime, filename)
        ?: throw IOException("cannot create $filename")

    val input = resolver.openInputStream(source) ?: throw IOException("cannot read $sourceUri")
    input.use { stream ->
        resolver.openOutputStream(target, WRITE_TRUNCATE_MODE)?.use { stream.copyTo(it) }
            ?: throw IOException("cannot write $filename")
    }

    return findChild(context, parent, filename) ?: throw IOException("missing $filename")
}
