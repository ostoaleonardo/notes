package com.monospace.notes.repository

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import uniffi.engine.Engine
import uniffi.engine.FsRepositoryHandle
import uniffi.engine.RepositoryFiles
import uniffi.engine.StateHandle
import uniffi.engine.VersionsHandle
import java.util.concurrent.ConcurrentHashMap

internal class RepositoryRuntime(
    private val contextProvider: () -> Context,
    val sendEvent: (String, Map<String, Any?>) -> Unit
) {
    val context: Context
        get() = contextProvider()

    val readDispatcher = Dispatchers.IO.limitedParallelism(READ_PARALLELISM)
    val indexLock = Mutex()
    val searches = SearchRegistry()

    private val engines = ConcurrentHashMap<String, Engine>()

    private val versionStores = ConcurrentHashMap<String, VersionsHandle>()
    private val stateStores = ConcurrentHashMap<String, StateHandle>()

    fun engine(repositoryId: String): Engine =
        engines.getOrPut(repositoryId) { openEngine(context, repositoryId) }

    fun removeEngine(repositoryId: String) {
        engines.remove(repositoryId)?.close()

        val database = indexDatabase(context, repositoryId)

        database.delete()
        INDEX_DATABASE_EXTRAS.forEach { java.io.File(database.path + it).delete() }
    }

    fun versionsFor(rootPath: String): VersionsHandle =
        versionStores.getOrPut(rootPath) { VersionsHandle(repositoryFor(rootPath)) }

    fun stateFor(rootPath: String): StateHandle =
        stateStores.getOrPut(rootPath) { StateHandle(repositoryFor(rootPath)) }
}

internal fun repositoryFor(rootPath: String): RepositoryFiles = FsRepositoryHandle(rootPath)
