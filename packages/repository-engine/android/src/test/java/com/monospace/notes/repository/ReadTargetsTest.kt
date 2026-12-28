package com.monospace.notes.repository

import org.junit.Assert.assertEquals
import org.junit.Test
import uniffi.engine.ReadHeadingReport
import uniffi.engine.ReadWindowReport
import uniffi.engine.WindowFootnoteReport

class ReadTargetsTest {
    @Test
    fun `a window carries its text and the footnotes used before it`() {
        val window = ReadWindowReport("text", listOf(WindowFootnoteReport(1u, "a", 2u)))

        val footnote = mapOf(
            ReadTargetKeys.ID to 1L,
            ReadTargetKeys.LABEL to "a",
            ReadTargetKeys.BEFORE to 2L
        )

        assertEquals("text", readWindowToMap(window)[ReadTargetKeys.TEXT])
        assertEquals(listOf(footnote), readWindowToMap(window)[ReadTargetKeys.FOOTNOTES])
    }

    @Test
    fun `a heading location carries its block and its place in it`() {
        val map = readHeadingToMap(ReadHeadingReport(4u, "Title", 2u, 1u))

        assertEquals(4L, map[ReadTargetKeys.BLOCK])
        assertEquals("Title", map[ReadTargetKeys.TEXT])
        assertEquals(2L, map[ReadTargetKeys.INDEX_IN_BLOCK])
        assertEquals(1L, map[ReadTargetKeys.OCCURRENCE])
    }
}
