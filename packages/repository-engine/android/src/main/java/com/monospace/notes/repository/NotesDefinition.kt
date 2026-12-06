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
                rootPath: String,
                folderPath: String,
                filename: String,
                text: String,
                expectedModified: Double?
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).saveNote(
                    folderPath,
                    noteSinkFor(rootPath, folderPath),
                    filename,
                    text,
                    expectedModified?.toLong()
                )

                saveReportToMap(report)
            }
        }

    AsyncFunction("noteModified") Coroutine
        { rootPath: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                noteSinkFor(rootPath, folderPath).stat(filename)?.modified?.toDouble()
            }
        }

    AsyncFunction("saveNotes") Coroutine
        {
                repositoryId: String,
                rootPath: String,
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
                    .saveNotes(folderPath, noteSinkFor(rootPath, folderPath), requests)
                    .map(::saveReportToMap)
            }
        }

    AsyncFunction("renameNote") Coroutine
        {
                repositoryId: String,
                rootPath: String,
                folderPath: String,
                from: String,
                to: String,
                text: String
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).renameNote(
                    folderPath,
                    noteSinkFor(rootPath, folderPath),
                    RenameRequest(from, to, text, joinPath(folderPath, from), joinPath(folderPath, to)),
                    versionsFor(rootPath)
                )

                saveReportToMap(report)
            }
        }

    AsyncFunction("deleteNote") Coroutine
        { repositoryId: String, rootPath: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).deleteNote(folderPath, noteSinkFor(rootPath, folderPath), filename)
            }
        }

    AsyncFunction("renameFolder") Coroutine
        { repositoryId: String, rootPath: String, path: String, newName: String ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val newPath = engine(repositoryId).renameFolder(
                        repositoryFor(rootPath),
                        versionsFor(rootPath),
                        path,
                        newName
                    )

                    mapOf(RenamedKeys.PATH to newPath)
                }
            }
        }

    AsyncFunction("removeFolder") Coroutine
        { repositoryId: String, rootPath: String, path: String, dropVersions: Boolean ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).removeFolder(
                        repositoryFor(rootPath),
                        versionsFor(rootPath),
                        path,
                        dropVersions
                    )
                }
            }
        }

    AsyncFunction("trashNote") Coroutine
        {
                repositoryId: String,
                rootPath: String,
                folderPath: String,
                filename: String,
                trashPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).trashNote(
                        repositoryFor(rootPath),
                        versionsFor(rootPath),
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
                rootPath: String,
                filename: String,
                fromPath: String,
                toPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val report = engine(repositoryId).moveNote(
                        repositoryFor(rootPath),
                        versionsFor(rootPath),
                        MoveRequest(filename, fromPath, toPath),
                        noteSinkFor(rootPath, toPath)
                    )

                    moveReportToMap(report)
                }
            }
        }
}
