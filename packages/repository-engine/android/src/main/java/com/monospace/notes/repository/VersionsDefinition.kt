package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.VersionRequest

internal fun ModuleDefinitionBuilder.defineVersions(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("versionsRead") Coroutine { rootUri: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootUri).read(notePath) }
    }

    AsyncFunction("versionsWrite") Coroutine { rootUri: String, notePath: String, json: String ->
        withContext(Dispatchers.IO) { versionsFor(rootUri).write(notePath, json) }
    }

    AsyncFunction("versionsDelete") Coroutine { rootUri: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootUri).delete(notePath) }
    }

    AsyncFunction("versionsCommit") Coroutine
        {
                rootUri: String,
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
                    rootUri
                ).commit(
                    notePath,
                    VersionRequest(id, title, content, createdAt.toLong(), maxVersions.toUInt(), maxAgeMs.toLong())
                )
            }
        }

    AsyncFunction("versionsMigrateLegacy") Coroutine { rootUri: String, folderPath: String ->
        withContext(Dispatchers.IO) { versionsFor(rootUri).migrateLegacy(folderPath, folderPath) }
    }
}
