package com.monospace.notes.repository

import uniffi.engine.ReadHeadingReport
import uniffi.engine.ReadWindowReport

internal fun readWindowToMap(window: ReadWindowReport): Map<String, Any> = mapOf(
    ReadTargetKeys.TEXT to window.text,
    ReadTargetKeys.FOOTNOTES to window.footnotes.map {
        mapOf(
            ReadTargetKeys.ID to it.index.toLong(),
            ReadTargetKeys.LABEL to it.label,
            ReadTargetKeys.BEFORE to it.before.toLong()
        )
    }
)

internal fun readHeadingToMap(heading: ReadHeadingReport): Map<String, Any> = mapOf(
    ReadTargetKeys.BLOCK to heading.block.toLong(),
    ReadTargetKeys.TEXT to heading.text,
    ReadTargetKeys.INDEX_IN_BLOCK to heading.indexInBlock.toLong(),
    ReadTargetKeys.OCCURRENCE to heading.occurrence.toLong()
)
