package com.monospace.notes.repository

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import uniffi.engine.BlockIndexReport
import uniffi.engine.BlockReport
import uniffi.engine.FootnoteReport
import uniffi.engine.FootnoteUseReport
import uniffi.engine.HeadingLocationReport
import uniffi.engine.HeadingReport

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class NoteBlocksTest {
    @get:Rule
    val folder = TemporaryFolder()

    @Test
    fun `a range read returns exactly the text between two byte offsets`() {
        val file = folder.newFile("a.md").apply { writeText("héllo\n\nwörld\n") }
        val size = file.length()

        assertEquals("héllo\n\n", readRange(file, 0, 8, size))
        assertEquals("wörld\n", readRange(file, 8, size, size))
    }

    @Test
    fun `a range that cuts a character in half is rejected`() {
        val file = folder.newFile("a.md").apply { writeText("héllo") }

        assertNull(readRange(file, 0, 2, file.length()))
    }

    @Test
    fun `a range read of a file that changed size is rejected`() {
        val file = folder.newFile("a.md").apply { writeText("hello") }

        assertNull(readRange(file, 0, 3, expectedSize = 99))
    }

    @Test
    fun `a range outside the file is rejected`() {
        val file = folder.newFile("a.md").apply { writeText("hello") }

        assertNull(readRange(file, 0, 50, file.length()))
        assertNull(readRange(file, 4, 2, file.length()))
    }

    @Test
    fun `scanning returns blocks that cover the file and read back as the same text`() {
        val text = "one\n\ntwo\n\nthree ü\n"
        val file = folder.newFile("a.md").apply { writeText(text) }

        val scan = scanBlocks(
            file,
            targetBytes = 1,
            maxBytes = 4096,
            scanner = ::splitOnBlankLines
        ) as BlockScan.Scanned
        val joined = scan.index.blocks.joinToString("") {
            readRange(file, it.start.toLong(), it.end.toLong(), scan.size)!!
        }

        assertTrue(scan.index.blocks.size > 1)
        assertEquals(text, joined)
    }

    @Test
    fun `the index map carries the footnote numbering and the heading locations`() {
        val index = BlockIndexReport(
            0u,
            listOf(BlockReport(0u, 5u, 0u, 1u, false, listOf(FootnoteUseReport(0u, 2u)))),
            emptyList(),
            listOf(FootnoteReport("a", 3u, 0u)),
            listOf(HeadingLocationReport(2u, "Title", 0u))
        )
        val map = blockIndexToMap(index)
        val block = (map[BlockKeys.BLOCKS] as List<*>).single() as Map<*, *>
        val used = (block[BlockKeys.FOOTNOTES] as List<*>).single() as Map<*, *>
        val footnote = (map[BlockKeys.FOOTNOTES] as List<*>).single() as Map<*, *>

        assertEquals(0L, used[BlockKeys.INDEX])
        assertEquals(2L, used[BlockKeys.BEFORE])
        assertEquals("a", footnote[BlockKeys.LABEL])
        assertEquals(3L, footnote[BlockKeys.REFERENCES])
        assertEquals(0L, footnote[BlockKeys.FIRST_BLOCK])

        val heading = (map[BlockKeys.HEADINGS] as List<*>).single() as Map<*, *>

        assertEquals(2L, heading[BlockKeys.LEVEL])
        assertEquals("Title", heading[BlockKeys.TEXT])
        assertEquals(0L, heading[BlockKeys.BLOCK])
    }

    @Test
    fun `scanning a file that is not utf8 reports the problem`() {
        val file = folder.newFile("a.md").apply { writeBytes(byteArrayOf(0x66, 0xE9.toByte())) }

        assertEquals(BlockScan.Failed(ReadProblem.NOT_UTF8), scanBlocks(file, 1, 4096, ::splitOnBlankLines))
    }

    @Test
    fun `a heading list carries the level and text of each heading in order`() {
        val maps = headingsToMaps(listOf(HeadingReport(1u, "Title"), HeadingReport(3u, "Deep")))

        assertEquals(listOf(1L, 3L), maps.map { it[BlockKeys.LEVEL] })
        assertEquals(listOf("Title", "Deep"), maps.map { it[BlockKeys.TEXT] })
    }
}

private fun splitOnBlankLines(text: String, target: ULong, max: ULong): BlockIndexReport {
    val bytes = text.toByteArray()
    val cuts = Regex("\\n\\n").findAll(text).map { text.substring(0, it.range.last + 1).toByteArray().size }.toList()
    val ends = cuts + bytes.size
    val blocks = ends.mapIndexed { i, end ->
        BlockReport((if (i == 0) 0 else ends[i - 1]).toULong(), end.toULong(), 0u, 1u, false, emptyList())
    }

    return BlockIndexReport(0u, blocks, emptyList(), emptyList(), emptyList())
}
