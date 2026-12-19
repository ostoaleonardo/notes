package com.monospace.notes.repository

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import java.io.File

private const val EXTERNAL_AUTHORITY = "com.android.externalstorage.documents"

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class StorageAccessTest {
    @get:Rule
    val folder = TemporaryFolder()

    @Test
    fun `a primary storage tree uri resolves to its folder on disk`() {
        val path = treePathOf("content://$EXTERNAL_AUTHORITY/tree/primary%3ADocuments%2Fnotes")

        assertTrue(path!!.endsWith("/Documents/notes"))
    }

    @Test
    fun `a removable volume tree uri resolves under its volume`() {
        assertEquals("/storage/1234-ABCD/notes", treePathOf("content://$EXTERNAL_AUTHORITY/tree/1234-ABCD%3Anotes"))
    }

    @Test
    fun `a tree uri from another provider has no path`() {
        assertNull(treePathOf("content://com.example.cloud/tree/folder"))
    }

    @Test
    fun `reading skips unreadable files and keeps order`() = runBlocking {
        val note = File(folder.root, "a.md").apply { writeText("text") }

        val texts = readAll(listOf(note, File(folder.root, "gone.md")), Dispatchers.IO) { it }

        assertEquals(listOf("text", null), texts)
    }

    @Test
    fun `reading skips a file above the size limit without reading it`() {
        val big = File(folder.root, "big.md").apply { writeText("a".repeat(11)) }

        assertNull(readStrictText(big, maxBytes = 10))
    }

    @Test
    fun `reading accepts a file of exactly the size limit`() {
        val edge = File(folder.root, "edge.md").apply { writeText("a".repeat(10)) }

        assertEquals("a".repeat(10), readStrictText(edge, maxBytes = 10))
    }

    @Test
    fun `reading skips a file that is not valid utf-8`() {
        val latin1 = File(folder.root, "latin1.md").apply { writeBytes(byteArrayOf(99, 97, 102, 0xE9.toByte())) }

        assertNull(readStrictText(latin1))
    }

    @Test
    fun `reading keeps multibyte utf-8 text intact`() {
        val note = File(folder.root, "utf8.md").apply { writeText("café € 😀") }

        assertEquals("café € 😀", readStrictText(note))
    }

    @Test
    fun `reading skips oversized and invalid files but keeps the rest in order`() = runBlocking {
        val good = File(folder.root, "good.md").apply { writeText("ok") }
        val bad = File(folder.root, "bad.md").apply { writeBytes(byteArrayOf(0xE9.toByte())) }

        assertEquals(listOf("ok", null), readAll(listOf(good, bad), Dispatchers.IO) { it })
    }

    @Test
    fun `a failed read names its cause`() {
        val big = File(folder.root, "big.md").apply { writeText("a".repeat(11)) }
        val latin1 = File(folder.root, "latin1.md").apply { writeBytes(byteArrayOf(0xE9.toByte())) }
        val ok = File(folder.root, "ok.md").apply { writeText("ok") }

        assertEquals(TextRead.Failed(ReadProblem.TOO_LARGE), readText(big, maxBytes = 10))
        assertEquals(TextRead.Failed(ReadProblem.NOT_UTF8), readText(latin1))
        assertEquals(TextRead.Text("ok"), readText(ok))
    }
}
