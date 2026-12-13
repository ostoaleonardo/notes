package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.stateApply
import uniffi.engine.stateNormalize

internal fun ModuleDefinitionBuilder.defineState(runtime: RepositoryRuntime) = with(runtime) {
    Function("stateNormalize") { name: String, json: String -> stateNormalize(name, json) }

    Function("stateApply") { name: String, json: String, action: String ->
        stateApply(name, json, action)
    }

    AsyncFunction("stateRead") Coroutine { repositoryId: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).read(name) }
    }

    AsyncFunction("stateWrite") Coroutine { repositoryId: String, name: String, json: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).write(name, json) }
    }

    AsyncFunction("stateUpdate") Coroutine { repositoryId: String, name: String, action: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).update(name, action) }
    }

    AsyncFunction("stateDelete") Coroutine { repositoryId: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(repositoryId).delete(name) }
    }
}
