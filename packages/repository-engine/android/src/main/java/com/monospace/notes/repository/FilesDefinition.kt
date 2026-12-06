package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.IOException

internal fun ModuleDefinitionBuilder.defineFiles(runtime: RepositoryRuntime) = with(runtime) {
    Function("entryInfo") { rootPath: String, path: String ->
        entryInfo(rootPath, path)
    }

    Function("writeNoteFile") { rootPath: String, folderPath: String, filename: String, text: String ->
        noteSinkFor(rootPath, folderPath).write(filename, text).modified.toDouble()
    }

    Function("deleteNoteFile") { rootPath: String, folderPath: String, filename: String ->
        noteSinkFor(rootPath, folderPath).delete(filename)
    }

    Function("createFolder") { rootPath: String, path: String ->
        repositoryFor(rootPath).createDir(path)
    }

    AsyncFunction("copyFileIntoFolder") Coroutine { sourceUri: String, rootPath: String, folderPath: String, filename: String ->
        withContext(Dispatchers.IO) { copyIntoFolder(context, sourceUri, rootPath, folderPath, filename) }
    }

    Function("deleteFolder") { rootPath: String, path: String ->
        repositoryFor(rootPath).removeDir(path)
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
