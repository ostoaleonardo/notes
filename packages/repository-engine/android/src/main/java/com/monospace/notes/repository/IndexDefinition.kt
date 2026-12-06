package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineIndex(runtime: RepositoryRuntime) = with(runtime) {
    Events(INDEX_PROGRESS_EVENT)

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

    AsyncFunction("listIndexedNotes") Coroutine { repositoryId: String ->
        indexLock.withLock {
            withContext(Dispatchers.IO) { listIndexed(engine(repositoryId)) }
        }
    }

    AsyncFunction("queryIndex") Coroutine { repositoryId: String, sql: String, params: List<Any?> ->
        withContext(Dispatchers.IO) { runQuery(engine(repositoryId), sql, params) }
    }

    AsyncFunction("findBacklinkCandidates") Coroutine { repositoryId: String, names: List<String>, markdownTarget: String ->
        withContext(Dispatchers.IO) {
            toRefs(engine(repositoryId).backlinkCandidates(names, markdownTarget))
        }
    }

    AsyncFunction("findMentionCandidates") Coroutine { repositoryId: String, terms: List<String> ->
        withContext(Dispatchers.IO) {
            engine(repositoryId).mentionCandidates(terms)?.let(::toRefs)
        }
    }

    AsyncFunction("listNoteMetadata") Coroutine { repositoryId: String, folderPaths: List<String> ->
        withContext(Dispatchers.IO) { engine(repositoryId).listNotes(folderPaths) }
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
