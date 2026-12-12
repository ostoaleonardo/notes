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
                folderPath: String,
                filename: String,
                text: String,
                expectedModified: Double?
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).saveNote(
                    folderPath,
                    sinkOf(repositoryId, folderPath),
                    filename,
                    text,
                    expectedModified?.toLong()
                )

                saveReportToMap(report)
            }
        }

    AsyncFunction("noteModified") Coroutine
        { repositoryId: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                sinkOf(repositoryId, folderPath).stat(filename)?.modified?.toDouble()
            }
        }

    AsyncFunction("saveNotes") Coroutine
        {
                repositoryId: String,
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
                    .saveNotes(folderPath, sinkOf(repositoryId, folderPath), requests)
                    .map(::saveReportToMap)
            }
        }

    AsyncFunction("renameNote") Coroutine
        {
                repositoryId: String,
                folderPath: String,
                from: String,
                to: String,
                text: String
            ->
            withContext(Dispatchers.IO) {
                val report = engine(repositoryId).renameNote(
                    folderPath,
                    sinkOf(repositoryId, folderPath),
                    RenameRequest(from, to, text, joinPath(folderPath, from), joinPath(folderPath, to)),
                    versionsFor(repositoryId)
                )

                saveReportToMap(report)
            }
        }

    AsyncFunction("deleteNote") Coroutine
        { repositoryId: String, folderPath: String, filename: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).deleteNote(folderPath, sinkOf(repositoryId, folderPath), filename)
            }
        }

    AsyncFunction("renameFolder") Coroutine
        { repositoryId: String, path: String, newName: String ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val newPath = engine(repositoryId).renameFolder(
                        filesOf(repositoryId),
                        versionsFor(repositoryId),
                        stateFor(repositoryId),
                        path,
                        newName
                    )

                    mapOf(RenamedKeys.PATH to newPath)
                }
            }
        }

    AsyncFunction("removeFolder") Coroutine
        { repositoryId: String, path: String, dropVersions: Boolean ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).removeFolder(
                        filesOf(repositoryId),
                        versionsFor(repositoryId),
                        stateFor(repositoryId),
                        path,
                        dropVersions
                    )
                }
            }
        }

    AsyncFunction("trashNote") Coroutine
        {
                repositoryId: String,
                folderPath: String,
                filename: String,
                trashPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    engine(repositoryId).trashNote(
                        filesOf(repositoryId),
                        versionsFor(repositoryId),
                        stateFor(repositoryId),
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
                filename: String,
                fromPath: String,
                toPath: String
            ->
            indexLock.withLock {
                withContext(Dispatchers.IO) {
                    val report = engine(repositoryId).moveNote(
                        filesOf(repositoryId),
                        versionsFor(repositoryId),
                        stateFor(repositoryId),
                        MoveRequest(filename, fromPath, toPath),
                        sinkOf(repositoryId, toPath)
                    )

                    moveReportToMap(report)
                }
            }
        }

    AsyncFunction("planNoteUpdate") Coroutine
        {
                repositoryId: String,
                folderPath: String,
                previousFilename: String,
                previousTitle: String,
                title: String
            ->
            withContext(Dispatchers.IO) {
                planReportToMap(
                    engine(repositoryId).planNoteUpdate(
                        filesOf(repositoryId),
                        sinkOf(repositoryId, folderPath),
                        folderPath,
                        previousFilename,
                        previousTitle,
                        title
                    )
                )
            }
        }

    AsyncFunction("createNote") Coroutine
        { repositoryId: String, folderPath: String, title: String, note: Map<String, Any?> ->
            withContext(Dispatchers.IO) {
                createReportToMap(
                    engine(repositoryId).createNote(
                        filesOf(repositoryId),
                        sinkOf(repositoryId, folderPath),
                        folderPath,
                        title,
                        notePartsOf(note)
                    )
                )
            }
        }

    AsyncFunction("updateNote") Coroutine
        { repositoryId: String, request: String ->
            withContext(Dispatchers.IO) {
                val parsed = updateRequestOf(request)

                updateReportToMap(
                    engine(repositoryId).updateNote(
                        filesOf(repositoryId),
                        versionsFor(repositoryId),
                        stateFor(repositoryId),
                        sinkOf(repositoryId, parsed.folderPath),
                        parsed
                    )
                )
            }
        }
}
