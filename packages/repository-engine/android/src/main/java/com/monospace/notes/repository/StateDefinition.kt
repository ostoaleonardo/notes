package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineState(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("stateRead") Coroutine { repositoryId: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).read(name) }
    }

    AsyncFunction("stateWrite") Coroutine { repositoryId: String, name: String, json: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).write(name, json) }
    }

    AsyncFunction("stateDelete") Coroutine { repositoryId: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).delete(name) }
    }
}
