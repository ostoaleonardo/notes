package com.monospace.notes.repository

import org.junit.Assert.assertEquals
import org.junit.Test
import uniffi.engine.BlockColumnReport
import uniffi.engine.BlockColumnsReport
import uniffi.engine.DefinitionColumnsReport
import uniffi.engine.FootnoteColumnsReport
import uniffi.engine.HeadingColumnsReport
import uniffi.engine.SpanColumnsReport

class BlockColumnsTest {
    private val report = BlockColumnsReport(
        1u,
        4u,
        BlockColumnReport(
            SpanColumnsReport(listOf(4uL, 10uL), listOf(10uL, 20uL)),
            listOf(0uL, 3uL),
            listOf(3uL, 5uL),
            listOf(1uL),
            listOf(1uL, 0uL),
            listOf(0uL, 2uL)
        ),
        DefinitionColumnsReport(SpanColumnsReport(listOf(30uL), listOf(8uL)), listOf(0uL)),
        FootnoteColumnsReport(listOf("a"), listOf(3uL), listOf(0uL)),
        HeadingColumnsReport(listOf(2uL), listOf("Title"), listOf(0uL))
    )

    @Test
    fun `the columns map carries the version and the body start`() {
        val map = blockColumnsToMap(report)

        assertEquals(1L, map[BlockColumnKeys.VERSION])
        assertEquals(4L, map[BlockColumnKeys.BODY_START])
    }

    @Test
    fun `the block columns keep the spans and the footnote uses as number lists`() {
        val blocks = blockColumnsToMap(report)[BlockColumnKeys.BLOCKS] as Map<*, *>

        assertEquals(listOf(4L, 10L), blocks[BlockColumnKeys.STARTS])
        assertEquals(listOf(10L, 20L), blocks[BlockColumnKeys.LENGTHS])
        assertEquals(listOf(1L), blocks[BlockColumnKeys.FORCED])
        assertEquals(listOf(0L, 2L), blocks[BlockColumnKeys.USES])
    }

    @Test
    fun `the footnote and heading columns carry their labels and texts`() {
        val map = blockColumnsToMap(report)
        val footnotes = map[BlockColumnKeys.FOOTNOTES] as Map<*, *>
        val headings = map[BlockColumnKeys.HEADINGS] as Map<*, *>

        assertEquals(listOf("a"), footnotes[BlockColumnKeys.LABELS])
        assertEquals(listOf(3L), footnotes[BlockColumnKeys.REFERENCES])
        assertEquals(listOf(2L), headings[BlockColumnKeys.LEVELS])
        assertEquals(listOf("Title"), headings[BlockColumnKeys.TEXTS])
    }

    @Test
    fun `the definition columns mark which definitions are footnotes`() {
        val definitions = blockColumnsToMap(report)[BlockColumnKeys.DEFINITIONS] as Map<*, *>

        assertEquals(listOf(30L), definitions[BlockColumnKeys.STARTS])
        assertEquals(listOf(0L), definitions[BlockColumnKeys.FOOTNOTE])
    }
}
