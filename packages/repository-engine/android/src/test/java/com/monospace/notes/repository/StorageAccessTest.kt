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
import java.io.IOException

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
    fun `subdirectories are sorted and skip hidden folders and files`() {
        File(folder.root, "b").mkdirs()
        File(folder.root, "a").mkdirs()
        File(folder.root, ".hidden").mkdirs()
        File(folder.root, "note.md").writeText("text")

        assertEquals(listOf("a", "b"), listSubdirectories(folder.root.path))
    }

    @Test
    fun `attachments skip notes and hidden entries and report their folder`() {
        File(folder.root, "files").mkdirs()
        File(folder.root, "files/photo.png").writeText("x")
        File(folder.root, "files/note.md").writeText("text")
        File(folder.root, ".trash").mkdirs()
        File(folder.root, ".trash/old.png").writeText("x")
        File(folder.root, "root.pdf").writeText("x")

        val found = mutableListOf<Triple<String, String, String>>()
        walkAttachments(folder.root, "", found)

        assertEquals(
            setOf("photo.png" to "files", "root.pdf" to ""),
            found.map { it.second to it.third }.toSet()
        )
    }

    @Test
    fun `reading skips unreadable files and keeps order`() = runBlocking {
        val note = File(folder.root, "a.md").apply { writeText("text") }

        val texts = readAll(listOf(note, File(folder.root, "gone.md")), Dispatchers.IO) { it }

        assertEquals(listOf("text", null), texts)
    }

    @Test
    fun `a folder path joins under the repository root`() {
        assertEquals(File("/root/a/b"), rootFile("/root", "a/b"))
        assertEquals(File("/root"), rootFile("/root"))
    }

    @Test
    fun `a path that climbs out of the repository is rejected`() {
        val root = folder.newFolder("repo").path

        listOf("../secret.md", "inner/../../secret.md", "inner\\..\\x", "..").forEach { path ->
            val failure = runCatching { rootFile(root, path) }.exceptionOrNull()

            assertTrue(path, failure is IOException)
        }
    }
}
