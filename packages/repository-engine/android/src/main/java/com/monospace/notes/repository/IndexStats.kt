package com.monospace.notes.repository

import android.content.Context
import uniffi.engine.Engine
import uniffi.engine.ProgressListener

data class IndexStats(
    val total: Int,
    val added: Int,
    val updated: Int,
    val removed: Int,
    val unchanged: Int,
    val unreadable: Int,
    val scanMs: Long,
    val readParseMs: Long,
    val writeMs: Long
)

private class ProgressBridge(private val onProgress: (done: Int, total: Int) -> Unit) : ProgressListener {
    override fun onProgress(done: UInt, total: UInt) = onProgress(done.toInt(), total.toInt())
}

internal fun indexRepository(
    context: Context,
    engine: Engine,
    rootPath: String,
    folderPath: String,
    onProgress: (done: Int, total: Int) -> Unit
): IndexStats {
    val listener = ProgressBridge(onProgress)
    val folder = rootFile(rootPath, folderPath)
    val creation = MediaStoreCreationSource(context, folder)
    val report = engine.syncDirectory(folderPath, folder.path, creation, listener)

    return IndexStats(
        total = report.total.toInt(),
        added = report.added.toInt(),
        updated = report.updated.toInt(),
        removed = report.removed.toInt(),
        unchanged = report.unchanged.toInt(),
        unreadable = report.unreadable.toInt(),
        scanMs = report.scanMs.toLong(),
        readParseMs = (report.readMs + report.parseMs).toLong(),
        writeMs = report.writeMs.toLong()
    )
}
