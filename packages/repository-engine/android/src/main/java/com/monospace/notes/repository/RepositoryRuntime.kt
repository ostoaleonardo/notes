package com.monospace.notes.repository

import android.content.Context
import android.util.Log
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.sync.Mutex
import uniffi.engine.Engine
import uniffi.engine.FsNoteSink
import uniffi.engine.FsRepositoryHandle
import uniffi.engine.NoteSink
import uniffi.engine.RepositoryFiles
import uniffi.engine.StateHandle
import uniffi.engine.VersionsHandle
import uniffi.engine.recoverPendingWrites
import java.io.File
import java.io.IOException
import java.util.concurrent.ConcurrentHashMap

internal class RepositoryRuntime(
    private val contextProvider: () -> Context,
    val sendEvent: (String, Map<String, Any?>) -> Unit,
    private val recoverWrites: (String) -> Unit = ::recoverPendingWrites
) {
    val context: Context
        get() = contextProvider()

    val readDispatcher = Dispatchers.IO.limitedParallelism(READ_PARALLELISM)
    val indexLock = Mutex()
    val searches = SearchRegistry()

    private val roots = ConcurrentHashMap<String, String>()
    private val engines = ConcurrentHashMap<String, Engine>()

    private val versionStores = ConcurrentHashMap<String, VersionsHandle>()
    private val stateStores = ConcurrentHashMap<String, StateHandle>()

    fun engine(repositoryId: String): Engine = engines.getOrPut(repositoryId) { openEngine(context, repositoryId) }

    fun removeEngine(repositoryId: String) {
        engines.remove(repositoryId)?.close()

        val database = indexDatabase(context, repositoryId)

        database.delete()
        INDEX_DATABASE_EXTRAS.forEach { java.io.File(database.path + it).delete() }
    }

    fun open(repositoryId: String, rootPath: String) {
        if (roots.put(repositoryId, rootPath) == null) {
            runCatching { recoverWrites(rootPath) }
                .onFailure { Log.w(LOG_TAG, "cannot recover pending writes", it) }
        }

        versionStores.remove(repositoryId)
        stateStores.remove(repositoryId)
    }

    fun rootOf(repositoryId: String): String =
        roots[repositoryId] ?: throw IOException("repository is not open: $repositoryId")

    fun filesOf(repositoryId: String): RepositoryFiles = FsRepositoryHandle(rootOf(repositoryId))

    fun sinkOf(repositoryId: String, folderPath: String): NoteSink {
        rootFile(rootOf(repositoryId), folderPath)

        return FsNoteSink(rootOf(repositoryId), folderPath)
    }

    fun versionsFor(repositoryId: String): VersionsHandle =
        versionStores.getOrPut(repositoryId) { VersionsHandle(filesOf(repositoryId)) }

    fun stateFor(repositoryId: String): StateHandle =
        stateStores.getOrPut(repositoryId) { StateHandle(filesOf(repositoryId)) }

    fun renameRoot(repositoryId: String, newName: String): String {
        val current = File(rootOf(repositoryId))
        val target = File(current.parentFile, newName)

        if (target.exists()) throw IOException("$newName already exists")
        if (!current.renameTo(target)) throw IOException("cannot rename ${current.name}")

        open(repositoryId, target.path)

        return target.path
    }
}
