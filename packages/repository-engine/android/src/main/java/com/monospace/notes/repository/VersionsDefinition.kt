package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.VersionRequest

internal fun ModuleDefinitionBuilder.defineVersions(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("versionsRead") Coroutine { repositoryId: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(repositoryId).read(notePath) }
    }

    AsyncFunction("versionsWrite") Coroutine { repositoryId: String, notePath: String, json: String ->
        withContext(Dispatchers.IO) { versionsFor(repositoryId).write(notePath, json) }
    }

    AsyncFunction("versionsDelete") Coroutine { repositoryId: String, notePath: String ->
        withContext(Dispatchers.IO) { versionsFor(repositoryId).delete(notePath) }
    }

    AsyncFunction("versionsCommit") Coroutine
        {
                repositoryId: String,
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
                    repositoryId
                ).commit(
                    notePath,
                    VersionRequest(id, title, content, createdAt.toLong(), maxVersions.toUInt(), maxAgeMs.toLong())
                )
            }
        }

    AsyncFunction("versionsMigrateLegacy") Coroutine { repositoryId: String, folderPath: String ->
        withContext(Dispatchers.IO) { versionsFor(repositoryId).migrateLegacy(folderPath, folderPath) }
    }
}
