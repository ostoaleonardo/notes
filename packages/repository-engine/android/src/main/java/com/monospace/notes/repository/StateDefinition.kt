package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

internal fun ModuleDefinitionBuilder.defineState(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("stateRead") Coroutine { rootPath: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(rootPath).read(name) }
    }

    AsyncFunction("stateWrite") Coroutine { rootPath: String, name: String, json: String ->
        withContext(Dispatchers.IO) { stateFor(rootPath).write(name, json) }
    }

    AsyncFunction("stateDelete") Coroutine { rootPath: String, name: String ->
        withContext(Dispatchers.IO) { stateFor(rootPath).delete(name) }
    }
}
