package com.monospace.notes.repository

import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.runBlocking
import uniffi.engine.Engine
import uniffi.engine.EngineException
import uniffi.engine.NoteReader
import uniffi.engine.SearchHandle

internal class PathNoteReader(
    private val rootPath: String,
    private val dispatcher: CoroutineDispatcher
) : NoteReader {
    override fun read(paths: List<String>): List<String?> =
        runBlocking { readAll(paths.map { rootFile(rootPath, it) }, dispatcher) { it } }
}

internal class SearchRegistry {
    private val handles = java.util.concurrent.ConcurrentHashMap<Int, SearchHandle>()
    private val warming = java.util.concurrent.atomic.AtomicBoolean(false)
    private val counter = java.util.concurrent.atomic.AtomicInteger(FIRST_SEARCH_ID)

    fun open(
        engine: Engine,
        rootPath: String,
        dispatcher: CoroutineDispatcher,
        requestJson: String
    ): Int? {
        val handle = try {
            engine.search(requestJson, PathNoteReader(rootPath, dispatcher))
        } catch (error: EngineException.InvalidQuery) {
            return null
        }

        return counter.getAndIncrement().also { handles[it] = handle }
    }

    fun step(id: Int, size: Int): Map<String, Any?> {
        val step = handles[id]?.step(size.toUInt())

        return mapOf(
            SearchKeys.FOLDER_PATHS to (step?.folderPaths ?: emptyList()),
            SearchKeys.FILENAMES to (step?.filenames ?: emptyList()),
            SearchKeys.DONE to (step?.done ?: true),
            SearchKeys.SCANNED to (step?.scanned?.toDouble() ?: 0.0),
            SearchKeys.TOTAL to (step?.total?.toDouble() ?: 0.0)
        )
    }

    fun close(id: Int) {
        handles.remove(id)?.cancel()
    }

    fun warm(
        engine: Engine,
        rootPath: String,
        dispatcher: CoroutineDispatcher,
        folderPaths: List<String>
    ) {
        if (!warming.compareAndSet(false, true)) return

        try {
            val warmup = engine.warm(folderPaths, PathNoteReader(rootPath, dispatcher))

            while (!warmup.step(WARM_STEP_SIZE.toUInt())) {
                continue
            }
        } finally {
            warming.set(false)
        }
    }
}

internal object SearchKeys {
    const val FOLDER_PATHS = "folderPaths"
    const val FILENAMES = "filenames"
    const val DONE = "done"
    const val SCANNED = "scanned"
    const val TOTAL = "total"
}

internal const val FIRST_SEARCH_ID = 1
internal const val WARM_STEP_SIZE = 200
