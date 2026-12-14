package com.monospace.notes.repository

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File
import java.io.IOException

class RepositoryRootsTest {
    @get:Rule
    val folder = TemporaryFolder()

    private val recovered = mutableListOf<String>()

    private fun runtime() = RepositoryRuntime({ error("unused") }, { _, _ -> }, { recovered.add(it) })

    @Test
    fun `pending writes are recovered only the first time a repository is opened`() {
        val runtime = runtime()

        runtime.open("repo", "/storage/notes")
        runtime.open("repo", "/storage/notes")

        assertEquals(listOf("/storage/notes"), recovered)
    }

    @Test
    fun `an opened repository resolves to its root`() {
        val runtime = runtime()

        runtime.open("repo", "/storage/notes")

        assertEquals("/storage/notes", runtime.rootOf("repo"))
    }

    @Test(expected = IOException::class)
    fun `a repository that was never opened has no root`() {
        runtime().rootOf("missing")
    }

    @Test
    fun `renaming moves the directory and points the repository at it`() {
        val runtime = runtime()
        val root = folder.newFolder("old")
        File(root, "note.md").writeText("text")
        runtime.open("repo", root.path)

        val path = runtime.renameRoot("repo", "fresh")

        assertEquals(File(root.parentFile, "fresh").path, path)
        assertEquals(path, runtime.rootOf("repo"))
        assertEquals("text", File(path, "note.md").readText())
        assertFalse(root.exists())
    }

    @Test
    fun `renaming onto an existing directory fails and keeps the root`() {
        val runtime = runtime()
        val root = folder.newFolder("old")
        folder.newFolder("taken")
        runtime.open("repo", root.path)

        val failed = runCatching { runtime.renameRoot("repo", "taken") }.isFailure

        assertTrue(failed)
        assertEquals(root.path, runtime.rootOf("repo"))
        assertTrue(root.exists())
    }
}
