package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.attachmentFilename
import java.io.File
import java.io.IOException

internal fun ModuleDefinitionBuilder.defineFiles(runtime: RepositoryRuntime) = with(runtime) {
    Function("entryInfo") { repositoryId: String, path: String ->
        entryInfo(rootOf(repositoryId), path)
    }

    Function("writeNoteFile") { repositoryId: String, folderPath: String, filename: String, text: String ->
        sinkOf(repositoryId, folderPath).write(filename, text).modified.toDouble()
    }

    Function("deleteNoteFile") { repositoryId: String, folderPath: String, filename: String ->
        sinkOf(repositoryId, folderPath).delete(filename)
    }

    Function("createFolder") { repositoryId: String, path: String ->
        filesOf(repositoryId).createDir(path)
    }

    AsyncFunction("copyFileIntoFolder") Coroutine { uri: String, id: String, folder: String, name: String ->
        withContext(Dispatchers.IO) { copyIntoFolder(context, uri, rootOf(id), folder, name) }
    }

    AsyncFunction("importAttachment") Coroutine
        { uri: String, id: String, folder: String, mimeType: String? ->
            withContext(Dispatchers.IO) {
                copyIntoFolder(context, uri, rootOf(id), folder, attachmentFilename(mimeType, uri))
            }
        }

    Function("deleteFolder") { repositoryId: String, path: String ->
        filesOf(repositoryId).removeDir(path)
    }
}

private fun entryInfo(rootPath: String, path: String): Map<String, Any?>? {
    val file = rootFile(rootPath, path).takeIf { it.exists() } ?: return null

    return mapOf(
        EntryKeys.IS_DIRECTORY to file.isDirectory,
        EntryKeys.LAST_MODIFIED to file.lastModified().toDouble(),
        EntryKeys.SIZE to file.length().toDouble()
    )
}

private fun copyIntoFolder(
    context: Context,
    sourceUri: String,
    rootPath: String,
    folderPath: String,
    filename: String
): Map<String, Any?> {
    val directory = rootFile(rootPath, folderPath).also { it.mkdirs() }
    val target = File(directory, filename)

    val input = context.contentResolver.openInputStream(Uri.parse(sourceUri))
        ?: throw IOException("cannot read $sourceUri")

    input.use { stream -> target.outputStream().use { stream.copyTo(it) } }

    return entryOf(target)
}
