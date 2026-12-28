package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.withContext
import uniffi.engine.ReadDocument

internal fun ModuleDefinitionBuilder.defineReadDocument(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("openReadDocument") Coroutine { text: String, targetBytes: Long, maxBytes: Long ->
        withContext(readDispatcher) {
            ReadDocumentRef(ReadDocument.open(text, targetBytes.toULong(), maxBytes.toULong()), text.length)
        }
    }

    Class(ReadDocumentRef::class) {
        AsyncFunction("columns") { document: ReadDocumentRef -> blockColumnsToMap(document.ref.columns()) }

        AsyncFunction("window") { document: ReadDocumentRef, position: Long ->
            document.ref.window(position.toULong())?.let(::readWindowToMap)
        }

        AsyncFunction("footnoteBlock") { document: ReadDocumentRef, number: Long ->
            document.ref.footnoteBlock(number.toULong())?.toLong()
        }

        AsyncFunction("heading") { document: ReadDocumentRef, anchor: String?, position: Long? ->
            document.ref.heading(anchor, position?.toULong())?.let(::readHeadingToMap)
        }
    }
}
