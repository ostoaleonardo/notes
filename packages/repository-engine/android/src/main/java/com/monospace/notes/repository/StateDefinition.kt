package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineState(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("stateRead") Coroutine { rootUri: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(rootUri).read(name) }
    }

    AsyncFunction("stateWrite") Coroutine { rootUri: String, name: String, json: String ->
        withContext(Dispatchers.IO) { stateFor(rootUri).write(name, json) }
    }

    AsyncFunction("stateDelete") Coroutine { rootUri: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(rootUri).delete(name) }
    }
}
