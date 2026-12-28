package com.monospace.notes.repository

import org.junit.Assert.assertEquals
import org.junit.Test
import uniffi.engine.BlockColumnReport
import uniffi.engine.BlockColumnsReport
import uniffi.engine.SpanColumnsReport

class BlockColumnsTest {
    private val report = BlockColumnsReport(
        3u,
        4u,
        BlockColumnReport(
            SpanColumnsReport(listOf(4uL, 10uL), listOf(10uL, 20uL)),
            listOf(0uL, 3uL),
            listOf(3uL, 5uL),
            listOf(1uL)
        ),
        3u
    )

    @Test
    fun `the columns map carries the version and the body start`() {
        val map = blockColumnsToMap(report)

        assertEquals(3L, map[BlockColumnKeys.VERSION])
        assertEquals(4L, map[BlockColumnKeys.BODY_START])
    }

    @Test
    fun `the block columns keep the spans as number lists`() {
        val blocks = blockColumnsToMap(report)[BlockColumnKeys.BLOCKS] as Map<*, *>

        assertEquals(listOf(4L, 10L), blocks[BlockColumnKeys.STARTS])
        assertEquals(listOf(10L, 20L), blocks[BlockColumnKeys.LENGTHS])
        assertEquals(listOf(1L), blocks[BlockColumnKeys.FORCED])
    }

    @Test
    fun `the footnotes travel as a count`() {
        assertEquals(3L, blockColumnsToMap(report)[BlockColumnKeys.FOOTNOTES])
    }
}
