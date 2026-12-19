package com.monospace.notes.repository

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.content.pm.PermissionInfo
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.DocumentsContract
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import uniffi.engine.validateRelativePath
import java.io.File
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction

internal fun revokePermissions(context: Context) {
    val resolver = context.contentResolver
    val access = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

    resolver.persistedUriPermissions.forEach { resolver.releasePersistableUriPermission(it.uri, access) }

    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return

    val packageManager = context.packageManager
    val info = packageManager.getPackageInfo(
        context.packageName,
        PackageManager.PackageInfoFlags.of(PackageManager.GET_PERMISSIONS.toLong())
    )
    val runtimePermissions = granted(info).filter { name ->
        runCatching {
            packageManager.getPermissionInfo(name, 0).protection == PermissionInfo.PROTECTION_DANGEROUS
        }.getOrDefault(false)
    }

    if (runtimePermissions.isNotEmpty()) context.revokeSelfPermissionsOnKill(runtimePermissions)
}

private fun granted(info: PackageInfo): List<String> {
    val names = info.requestedPermissions ?: return emptyList()
    val flags = info.requestedPermissionsFlags ?: return emptyList()

    return names.filterIndexed { index, _ -> flags[index] and PackageInfo.REQUESTED_PERMISSION_GRANTED != 0 }
}

internal var hasDirectAccess: () -> Boolean = {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        Environment.isExternalStorageManager()
    } else {
        Environment.getExternalStorageDirectory().canWrite()
    }
}

internal fun rootFile(rootPath: String, path: String = ""): File {
    validateRelativePath(path)

    return if (path.isEmpty()) File(rootPath) else File(rootPath, path)
}

internal fun joinPath(folderPath: String, filename: String): String =
    if (folderPath.isEmpty()) filename else folderPath + PATH_SEPARATOR + filename

internal fun treePathOf(treeUri: String): String? {
    val uri = Uri.parse(treeUri)

    if (uri.authority != EXTERNAL_STORAGE_AUTHORITY) return null

    val documentId = runCatching { DocumentsContract.getTreeDocumentId(uri) }.getOrNull() ?: return null
    val volume = documentId.substringBefore(VOLUME_SEPARATOR)
    val relativePath = documentId.substringAfter(VOLUME_SEPARATOR, "")
    val root = if (volume == PRIMARY_VOLUME) Environment.getExternalStorageDirectory() else File("/storage/$volume")

    return File(root, relativePath).path
}

internal fun storageRoots(): List<Map<String, String>> {
    val primary = Environment.getExternalStorageDirectory()
    val removable = File(STORAGE_ROOT).listFiles().orEmpty().filter {
        it.isDirectory && it.name !in NON_VOLUME_NAMES && it.canRead()
    }

    return (listOf(primary) + removable).map { mapOf(RootKeys.NAME to it.name, RootKeys.PATH to it.path) }
}

internal fun entryOf(file: File): Map<String, Any?> = mapOf(
    EntryKeys.URI to Uri.fromFile(file).toString(),
    EntryKeys.NAME to file.name,
    EntryKeys.IS_DIRECTORY to file.isDirectory,
    EntryKeys.LAST_MODIFIED to file.lastModified().toDouble(),
    EntryKeys.SIZE to file.length().toDouble()
)

internal fun listDirectory(directory: File): List<Map<String, Any?>> = directory.listFiles().orEmpty().map(::entryOf)

internal fun toColumns(entries: List<Map<String, Any?>>): Map<String, List<Any?>> = mapOf(
    ColumnKeys.URIS to entries.map { it[EntryKeys.URI] },
    ColumnKeys.NAMES to entries.map { it[EntryKeys.NAME] },
    ColumnKeys.DIRECTORIES to entries.map { it[EntryKeys.IS_DIRECTORY] },
    ColumnKeys.LAST_MODIFIED to entries.map { it[EntryKeys.LAST_MODIFIED] },
    ColumnKeys.SIZES to entries.map { it[EntryKeys.SIZE] }
)

internal enum class ReadProblem(val code: String) {
    TOO_LARGE("too_large"),
    NOT_UTF8("not_utf8"),
    UNREADABLE("unreadable")
}

internal sealed interface TextRead {
    data class Text(val value: String) : TextRead
    data class Failed(val problem: ReadProblem) : TextRead
}

internal fun readText(file: File, maxBytes: Long = MAX_NOTE_READ_BYTES): TextRead {
    if (file.length() > maxBytes) return TextRead.Failed(ReadProblem.TOO_LARGE)

    val bytes = runCatching { file.readBytes() }.getOrElse { return TextRead.Failed(ReadProblem.UNREADABLE) }
    val decoder = Charsets.UTF_8.newDecoder()
        .onMalformedInput(CodingErrorAction.REPORT)
        .onUnmappableCharacter(CodingErrorAction.REPORT)

    return runCatching { TextRead.Text(decoder.decode(ByteBuffer.wrap(bytes)).toString()) }
        .getOrElse { TextRead.Failed(ReadProblem.NOT_UTF8) }
}

internal fun readStrictText(file: File, maxBytes: Long = MAX_NOTE_READ_BYTES): String? =
    (readText(file, maxBytes) as? TextRead.Text)?.value

suspend fun <T> readAll(files: List<File>, dispatcher: CoroutineDispatcher, transform: (String) -> T): List<T?> =
    coroutineScope {
        files.map { file ->
            async(dispatcher) { readStrictText(file)?.let(transform) }
        }.awaitAll()
    }
