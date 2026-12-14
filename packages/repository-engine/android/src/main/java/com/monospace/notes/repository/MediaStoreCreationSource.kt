package com.monospace.notes.repository

import android.content.ContentResolver
import android.content.Context
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.util.Log
import uniffi.engine.CreationSource
import java.io.File
import java.util.concurrent.TimeUnit

internal class MediaStoreCreationSource(private val context: Context, private val folder: File) : CreationSource {
    override fun created(filenames: List<String>): List<Long?> {
        val dates = runCatching { datesByPath() }
            .onFailure { Log.w(LOG_TAG, "cannot read creation dates", it) }
            .getOrDefault(emptyMap())

        return filenames.map { dates[File(folder, it).path] }
    }

    private fun datesByPath(): Map<String, Long> {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) return emptyMap()

        val arguments = Bundle().apply {
            putString(ContentResolver.QUERY_ARG_SQL_SELECTION, PATH_SELECTION)
            putStringArray(ContentResolver.QUERY_ARG_SQL_SELECTION_ARGS, arrayOf("${folder.path}/%"))
            putInt(MediaStore.QUERY_ARG_MATCH_PENDING, MediaStore.MATCH_INCLUDE)
        }
        val columns = arrayOf(MediaStore.MediaColumns.DATA, MediaStore.MediaColumns.DATE_ADDED)
        val dates = HashMap<String, Long>()

        context.contentResolver
            .query(MediaStore.Files.getContentUri(EXTERNAL_VOLUMES), columns, arguments, null)
            ?.use { cursor ->
                while (cursor.moveToNext()) {
                    dates[cursor.getString(0)] = TimeUnit.SECONDS.toMillis(cursor.getLong(1))
                }
            }

        return dates
    }
}
