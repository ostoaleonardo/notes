package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.VersionRequest

internal fun ModuleDefinitionBuilder.defineVersions(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("versionsRead") Coroutine { rootPath: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootPath).read(notePath) }
    }

    AsyncFunction("versionsWrite") Coroutine { rootPath: String, notePath: String, json: String ->
        withContext(Dispatchers.IO) { versionsFor(rootPath).write(notePath, json) }
    }

    AsyncFunction("versionsDelete") Coroutine { rootPath: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootPath).delete(notePath) }
    }

    AsyncFunction("versionsCommit") Coroutine
        {
                rootPath: String,
                notePath: String,
                title: String,
                content: String,
                id: String,
                createdAt: Double,
                maxVersions: Int,
                maxAgeMs: Double
            ->
            withContext(Dispatchers.IO) {
                versionsFor(
                    rootPath
                ).commit(
                    notePath,
                    VersionRequest(id, title, content, createdAt.toLong(), maxVersions.toUInt(), maxAgeMs.toLong())
                )
            }
        }

    AsyncFunction("versionsMigrateLegacy") Coroutine { rootPath: String, folderPath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootPath).migrateLegacy(folderPath, folderPath) }
    }
}
