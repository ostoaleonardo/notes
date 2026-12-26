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
        BlockColumnKeys.FORCED to columns.blocks.forced.longs(),
        BlockColumnKeys.USE_COUNTS to columns.blocks.useCounts.longs(),
        BlockColumnKeys.USES to columns.blocks.uses.longs()
    ),
    BlockColumnKeys.DEFINITIONS to columns.definitions.spans.toMap() + mapOf(
        BlockColumnKeys.FOOTNOTE to columns.definitions.footnote.longs()
    ),
    BlockColumnKeys.FOOTNOTES to mapOf(
        BlockColumnKeys.LABELS to columns.footnotes.labels,
        BlockColumnKeys.REFERENCES to columns.footnotes.references.longs(),
        BlockColumnKeys.FIRST_BLOCKS to columns.footnotes.firstBlocks.longs()
    ),
    BlockColumnKeys.HEADINGS to mapOf(
        BlockColumnKeys.LEVELS to columns.headings.levels.longs(),
        BlockColumnKeys.TEXTS to columns.headings.texts,
        BlockColumnKeys.BLOCKS to columns.headings.blocks.longs()
    )
)
