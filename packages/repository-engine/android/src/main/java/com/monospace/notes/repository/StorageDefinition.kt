package com.monospace.notes.repository

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import uniffi.engine.folderTree
import uniffi.engine.listAttachments
import uniffi.engine.listHeadings
import uniffi.engine.newRepository
import java.io.File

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

    Function("openRepository") { repositoryId: String, rootPath: String -> open(repositoryId, rootPath) }

    Function("addRepository") { rootPath: String ->
        val created = newRepository()

        open(created.id, rootPath)

        mapOf(
            NewRepositoryKeys.ID to created.id,
            NewRepositoryKeys.CREATED_AT to created.createdAt.toDouble()
        )
    }

    AsyncFunction("renameRepository") Coroutine { repositoryId: String, newName: String ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { renameRoot(repositoryId, newName) }
        }
    }

    Function("pathFromTreeUri") { treeUri: String -> treePathOf(treeUri) }

    Function("storageRoots") { storageRoots() }

    AsyncFunction("listAttachments") Coroutine { repositoryId: String ->
        withContext(Dispatchers.IO) {
            val files = listAttachments(rootOf(repositoryId), localeTag())

            mapOf(
                AttachmentKeys.FILES to files.map {
                    mapOf(
                        AttachmentKeys.ID to it.id,
                        AttachmentKeys.URI to it.uri,
                        AttachmentKeys.FOLDER to it.folder,
                        AttachmentKeys.FILENAME to it.filename,
                        AttachmentKeys.NAME to it.name,
                        AttachmentKeys.EXTENSION to it.extension,
                        AttachmentKeys.KIND to it.kind,
                        AttachmentKeys.MIME_TYPE to it.mimeType
                    )
                }
            )
        }
    }

    AsyncFunction("refreshAttachments") Coroutine { repositoryId: String ->
        withContext(Dispatchers.IO) { engine(repositoryId).refreshAttachments(rootOf(repositoryId)) }
    }

    AsyncFunction("resolveFiles") Coroutine { repositoryId: String, notePath: String, references: List<String> ->
        withContext(Dispatchers.IO) {
            engine(repositoryId).resolveFiles(rootOf(repositoryId), notePath, references)
        }
    }

    AsyncFunction("localizeImages") Coroutine { repositoryId: String, notePath: String, body: String ->
        withContext(Dispatchers.IO) {
            engine(repositoryId).localizeImages(rootOf(repositoryId), notePath, body).let {
                mapOf(
                    LocalizedBodyKeys.TEXT to it.text,
                    LocalizedBodyKeys.URIS to it.uris
                )
            }
        }
    }

    AsyncFunction("planFileRetargets") Coroutine { repositoryId: String, from: String, to: String ->
        withContext(Dispatchers.IO) {
            engine(repositoryId).planFileRetargets(rootOf(repositoryId), from, to).map {
                mapOf(
                    RetargetKeys.PATH to it.path,
                    RetargetKeys.TEXT to it.text,
                    RetargetKeys.MODIFIED to it.modified.toDouble()
                )
            }
        }
    }

    AsyncFunction("listFolder") Coroutine { repositoryId: String, folderPath: String ->
        withContext(Dispatchers.IO) { toColumns(listDirectory(rootFile(rootOf(repositoryId), folderPath))) }
    }

    AsyncFunction("folderTree") Coroutine { repositoryId: String, reserved: List<String> ->
        withContext(Dispatchers.IO) { folderTree(rootOf(repositoryId), reserved) }
    }

    AsyncFunction("noteReadProblem") Coroutine { repositoryId: String, path: String ->
        withContext(Dispatchers.IO) {
            (readText(rootFile(rootOf(repositoryId), path)) as? TextRead.Failed)?.problem?.code
        }
    }

    AsyncFunction("scanNoteBlocks") Coroutine { repositoryId: String, path: String, targetBytes: Long, maxBytes: Long ->
        withContext(readDispatcher) {
            blockScanToMap(scanBlocks(rootFile(rootOf(repositoryId), path), targetBytes, maxBytes))
        }
    }

    AsyncFunction("listHeadings") Coroutine { text: String ->
        withContext(readDispatcher) { headingsToMaps(listHeadings(text)) }
    }

    AsyncFunction("readNoteRange") Coroutine
        { repositoryId: String, path: String, start: Long, end: Long, expectedSize: Long ->
            withContext(readDispatcher) {
                readRange(rootFile(rootOf(repositoryId), path), start, end, expectedSize)
            }
        }

    AsyncFunction("readNotes") Coroutine { repositoryId: String, paths: List<String> ->
        readAll(paths.map { rootFile(rootOf(repositoryId), it) }, readDispatcher) { it }
    }
}
