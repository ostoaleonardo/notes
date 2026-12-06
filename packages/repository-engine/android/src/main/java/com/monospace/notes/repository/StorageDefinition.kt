package com.monospace.notes.repository

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineStorage(runtime: RepositoryRuntime) = with(runtime) {
    Function("hasDirectAccess") { hasDirectAccess() }

    Function("requestDirectAccess") {
        val intent = Intent(
            Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION,
            Uri.parse("package:${context.packageName}")
        )
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        context.startActivity(intent)
    }

    Function("revokePermissions") {
        revokePermissions(context)
    }

    Function("pathFromTreeUri") { treeUri: String -> treePathOf(treeUri) }

    Function("storageRoots") { storageRoots() }

    AsyncFunction("listDirectories") Coroutine { path: String ->
        withContext(Dispatchers.IO) { listSubdirectories(path) }
    }

    AsyncFunction("listAttachments") Coroutine { rootPath: String ->
        withContext(Dispatchers.IO) {
            val found = mutableListOf<Triple<String, String, String>>()
            walkAttachments(rootFile(rootPath), "", found)

            mapOf(
                ColumnKeys.URIS to found.map { it.first },
                ColumnKeys.NAMES to found.map { it.second },
                ColumnKeys.FOLDERS to found.map { it.third }
            )
        }
    }

    AsyncFunction("listFolder") Coroutine { rootPath: String, folderPath: String ->
        withContext(Dispatchers.IO) { toColumns(listDirectory(rootFile(rootPath, folderPath))) }
    }

    AsyncFunction("readNotes") Coroutine { rootPath: String, paths: List<String> ->
        readAll(paths.map { rootFile(rootPath, it) }, readDispatcher) { it }
    }
}
