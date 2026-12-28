package com.monospace.notes.repository

import uniffi.engine.BlockColumnsReport
import uniffi.engine.SpanColumnsReport

private fun List<ULong>.longs(): List<Long> = map { it.toLong() }

private fun SpanColumnsReport.toMap(): Map<String, Any> = mapOf(
    BlockColumnKeys.STARTS to starts.longs(),
    BlockColumnKeys.LENGTHS to lengths.longs()
)

internal fun blockColumnsToMap(columns: BlockColumnsReport): Map<String, Any> = mapOf(
    BlockColumnKeys.VERSION to columns.version.toLong(),
    BlockColumnKeys.BODY_START to columns.bodyStart.toLong(),
    BlockColumnKeys.BLOCKS to columns.blocks.spans.toMap() + mapOf(
        BlockColumnKeys.FIRST_LINES to columns.blocks.firstLines.longs(),
        BlockColumnKeys.LINE_COUNTS to columns.blocks.lineCounts.longs(),
        BlockColumnKeys.FORCED to columns.blocks.forced.longs()
    ),
    BlockColumnKeys.FOOTNOTES to columns.footnotes.toLong()
)
