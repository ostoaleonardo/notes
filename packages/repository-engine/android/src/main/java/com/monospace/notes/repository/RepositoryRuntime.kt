package com.monospace.notes.repository

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import uniffi.engine.Engine
import uniffi.engine.StateHandle
import uniffi.engine.VersionsHandle
import java.util.concurrent.ConcurrentHashMap

internal data class ActiveRepository(val repositoryId: String, val rootUri: String)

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

    @Volatile
    private var active: ActiveRepository? = null
    private val versionStores = ConcurrentHashMap<String, VersionsHandle>()
    private val stateStores = ConcurrentHashMap<String, StateHandle>()

    fun engine(repositoryId: String): Engine =
        engines.getOrPut(repositoryId) { openEngine(context, repositoryId) }

    fun setActive(repositoryId: String, rootUri: String) {
        active = ActiveRepository(repositoryId, rootUri)
    }

    fun active(): ActiveRepository = active ?: error("no active repository")

    fun activeEngine(): Engine = engine(active().repositoryId)

    fun removeEngine(repositoryId: String) {
        engines.remove(repositoryId)?.close()

        val database = indexDatabase(context, repositoryId)

        database.delete()
        INDEX_DATABASE_EXTRAS.forEach { java.io.File(database.path + it).delete() }
    }

    fun versionsFor(rootUri: String): VersionsHandle =
        versionStores.getOrPut("$rootUri#${hasDirectAccess()}") { VersionsHandle(repositoryFor(context, rootUri)) }

    fun stateFor(rootUri: String): StateHandle =
        stateStores.getOrPut("$rootUri#${hasDirectAccess()}") { StateHandle(repositoryFor(context, rootUri)) }
}
