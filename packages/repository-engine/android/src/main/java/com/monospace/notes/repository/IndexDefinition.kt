package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineIndex(runtime: RepositoryRuntime) = with(runtime) {
    Events(INDEX_PROGRESS_EVENT)

    Function("setActiveRepository") { repositoryId: String, rootUri: String -> setActive(repositoryId, rootUri) }

    AsyncFunction("indexRepository") Coroutine { repositoryId: String, rootUri: String, folderPath: String ->
        indexLock.withLock {
            withContext(Dispatchers.IO) {
                val stats = indexRepository(
                    context,
                    engine(repositoryId),
                    rootUri,
                    folderPath,
                    readDispatcher
                ) { done, total ->
                    sendEvent(
                        INDEX_PROGRESS_EVENT,
                        mapOf(
                            ProgressKeys.REPOSITORY_ID to repositoryId,
                            ProgressKeys.FOLDER_PATH to folderPath,
                            ProgressKeys.DONE to done,
                            ProgressKeys.TOTAL to total
                        )
                    )
                }

                mapOf(
                    StatsKeys.TOTAL to stats.total,
                    StatsKeys.ADDED to stats.added,
                    StatsKeys.UPDATED to stats.updated,
                    StatsKeys.REMOVED to stats.removed,
                    StatsKeys.UNCHANGED to stats.unchanged,
                    StatsKeys.UNREADABLE to stats.unreadable,
                    StatsKeys.SCAN_MS to stats.scanMs,
                    StatsKeys.READ_PARSE_MS to stats.readParseMs,
                    StatsKeys.WRITE_MS to stats.writeMs
                )
            }
        }
    }

    AsyncFunction("noteUris") Coroutine { rootUri: String, paths: List<String> ->
        withContext(Dispatchers.IO) { paths.map { documentUriOf(context, rootUri, it) } }
    }

    AsyncFunction("listIndexedNotes") Coroutine { ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { listIndexed(activeEngine()) }
        }
    }

    AsyncFunction("queryIndex") Coroutine { sql: String, params: List<Any?> ->
        withContext(Dispatchers.IO) { runQuery(activeEngine(), sql, params) }
    }

    AsyncFunction("findBacklinkCandidates") Coroutine { names: List<String>, markdownTarget: String ->
        withContext(Dispatchers.IO) {
            toRefs(activeEngine().backlinkCandidates(names, markdownTarget))
        }
    }

    AsyncFunction("findMentionCandidates") Coroutine { terms: List<String> ->
        withContext(Dispatchers.IO) {
            activeEngine().mentionCandidates(terms)?.let(::toRefs)
        }
    }

    AsyncFunction("listNoteMetadata") Coroutine { folderPaths: List<String> ->
        withContext(Dispatchers.IO) { activeEngine().listNotes(folderPaths) }
    }

    AsyncFunction("removeRepositoryIndex") Coroutine { repositoryId: String ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { removeEngine(repositoryId) }
        }
    }

    AsyncFunction("markNotesStale") Coroutine { repositoryId: String, folderPath: String, limit: Int ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { engine(repositoryId).markStale(folderPath, limit.toUInt()).toInt() }
        }
    }

    AsyncFunction("deleteFolderIndex") Coroutine { repositoryId: String, folderPath: String ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { engine(repositoryId).deleteFolder(folderPath) }
        }
    }
}
