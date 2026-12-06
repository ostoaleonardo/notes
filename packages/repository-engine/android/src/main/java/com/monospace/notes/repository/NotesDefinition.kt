package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import uniffi.engine.MoveRequest
import uniffi.engine.RenameRequest
import uniffi.engine.SaveRequest

internal fun ModuleDefinitionBuilder.defineNotes(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("saveNote") Coroutine
        {
                repositoryId: String,
                rootUri: String,
                folderPath: String,
                filename: String,
                text: String,
                expectedModified: Double?
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).saveNote(
                    folderPath,
                    noteSinkFor(context, rootUri, folderPath),
                    filename,
                    text,
                    expectedModified?.toLong()
                )

                saveReportToMap(report, documentUriOf(context, rootUri, joinPath(folderPath, filename)))
            }
        }

    AsyncFunction("noteModified") Coroutine
        { rootUri: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                noteSinkFor(context, rootUri, folderPath).stat(filename)?.modified?.toDouble()
            }
        }

    AsyncFunction("saveNotes") Coroutine
        {
                repositoryId: String,
                rootUri: String,
                folderPath: String,
                filenames: List<String>,
                texts: List<String>,
                expectedModified: List<Double?>
            ->
            withContext(Dispatchers.IO) {
                val requests = filenames.indices.map {
                    SaveRequest(filenames[it], texts[it], expectedModified[it]?.toLong())
                }

                engine(repositoryId)
                    .saveNotes(folderPath, noteSinkFor(context, rootUri, folderPath), requests)
                    .mapIndexed { index, report ->
                        saveReportToMap(
                            report,
                            documentUriOf(context, rootUri, joinPath(folderPath, filenames[index]))
                        )
                    }
            }
        }

    AsyncFunction("renameNote") Coroutine
        {
                repositoryId: String,
                rootUri: String,
                folderPath: String,
                from: String,
                to: String,
                text: String
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).renameNote(
                    folderPath,
                    noteSinkFor(context, rootUri, folderPath),
                    RenameRequest(from, to, text, joinPath(folderPath, from), joinPath(folderPath, to)),
                    versionsFor(rootUri)
                )

                saveReportToMap(report, documentUriOf(context, rootUri, joinPath(folderPath, to)))
            }
        }

    AsyncFunction("deleteNote") Coroutine
        { repositoryId: String, rootUri: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).deleteNote(folderPath, noteSinkFor(context, rootUri, folderPath), filename)
            }
        }

    AsyncFunction("renameFolder") Coroutine
        { repositoryId: String, rootUri: String, path: String, newName: String ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val newPath = engine(repositoryId).renameFolder(
                        repositoryFor(context, rootUri),
                        versionsFor(rootUri),
                        path,
                        newName
                    )

                    mapOf(
                        RenamedKeys.PATH to newPath,
                        RenamedKeys.URI to documentUriOf(context, rootUri, newPath) + PATH_SEPARATOR
                    )
                }
            }
        }

    AsyncFunction("removeFolder") Coroutine
        { repositoryId: String, rootUri: String, path: String, dropVersions: Boolean ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).removeFolder(
                        repositoryFor(context, rootUri),
                        versionsFor(rootUri),
                        path,
                        dropVersions
                    )
                }
            }
        }

    AsyncFunction("trashNote") Coroutine
        {
                repositoryId: String,
                rootUri: String,
                folderPath: String,
                filename: String,
                trashPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).trashNote(
                        repositoryFor(context, rootUri),
                        versionsFor(rootUri),
                        folderPath,
                        filename,
                        trashPath
                    )
                }
            }
        }

    AsyncFunction("moveNote") Coroutine
        {
                repositoryId: String,
                rootUri: String,
                filename: String,
                fromPath: String,
                toPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val report = engine(repositoryId).moveNote(
                        repositoryFor(context, rootUri),
                        versionsFor(rootUri),
                        MoveRequest(filename, fromPath, toPath),
                        noteSinkFor(context, rootUri, toPath)
                    )

                    moveReportToMap(report, documentUriOf(context, rootUri, joinPath(toPath, filename)))
                }
            }
        }
}
