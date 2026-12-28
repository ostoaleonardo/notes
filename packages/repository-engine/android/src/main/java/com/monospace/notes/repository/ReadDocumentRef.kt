package com.monospace.notes.repository

import expo.modules.kotlin.sharedobjects.SharedRef
import uniffi.engine.ReadDocument

internal class ReadDocumentRef(document: ReadDocument, private val size: Int) : SharedRef<ReadDocument>(document) {
    override fun sharedObjectDidRelease() = ref.destroy()

    override fun getAdditionalMemoryPressure(): Int = size
}
