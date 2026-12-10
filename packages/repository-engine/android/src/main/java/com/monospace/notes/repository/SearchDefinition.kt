package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.parseSearchQuery
import uniffi.engine.searchSnippets

internal fun ModuleDefinitionBuilder.defineSearch(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("searchOpen") Coroutine { repositoryId: String, requestJson: String ->
        withContext(Dispatchers.IO) {
            searches.open(engine(repositoryId), rootOf(repositoryId), readDispatcher, requestJson)
        }
    }

    AsyncFunction("searchStep") Coroutine { id: Int, size: Int ->
        withContext(Dispatchers.IO) { searches.step(id, size) }
    }

    AsyncFunction("searchWarm") Coroutine { repositoryId: String, folderPaths: List<String> ->
        withContext(Dispatchers.IO) {
            searches.warm(engine(repositoryId), rootOf(repositoryId), readDispatcher, folderPaths)
        }
    }

    Function("parseSearchQuery") { source: String -> parseSearchQuery(source) }

    Function("searchSnippets") { query: String, matchCase: Boolean, content: String, limit: Int ->
        searchSnippets(query, matchCase, content, limit.toUInt())
    }

    Function("searchClose") { id: Int -> searches.close(id) }
}
