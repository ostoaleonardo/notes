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
import uniffi.engine.AttachmentEntry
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
    fun `attachments walk nested folders and keep only accepted entries`() {
        File(folder.root, "files").mkdirs()
        File(folder.root, "files/photo.png").writeText("x")
        File(folder.root, "files/note.md").writeText("text")
        File(folder.root, ".trash").mkdirs()
        File(folder.root, ".trash/old.png").writeText("x")
        File(folder.root, "root.pdf").writeText("x")

        val found = mutableListOf<AttachmentEntry>()
        walkAttachments(folder.root, "", found) { name, _ -> name != ".trash" && name != "note.md" }

        assertEquals(
            setOf("photo.png" to "files", "root.pdf" to ""),
            found.map { it.filename to it.folder }.toSet()
        )
    }

    @Test
    fun `reading skips unreadable files and keeps order`() = runBlocking {
        val note = File(folder.root, "a.md").apply { writeText("text") }

        val texts = readAll(listOf(note, File(folder.root, "gone.md")), Dispatchers.IO) { it }

        assertEquals(listOf("text", null), texts)
    }
}
