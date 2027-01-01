package com.monospace.notes.repository

import android.provider.MediaStore

internal const val READ_PARALLELISM = 16
internal const val MAX_NOTE_READ_BYTES = 5L * 1024 * 1024
internal const val STORAGE_ROOT = "/storage"
internal val NON_VOLUME_NAMES = setOf("emulated", "self")
internal const val DATABASE_DIRECTORY = "SQLite"
internal const val EXTERNAL_STORAGE_AUTHORITY = "com.android.externalstorage.documents"
internal const val PRIMARY_VOLUME = "primary"
internal const val VOLUME_SEPARATOR = ":"
internal const val PATH_SEPARATOR = "/"
internal const val LOG_TAG = "RepositoryEngine"
internal const val EXTERNAL_VOLUMES = "external"
internal const val PATH_SELECTION = "${MediaStore.MediaColumns.DATA} LIKE ?"

internal object EntryKeys {
    const val URI = "uri"
    const val NAME = "name"
    const val IS_DIRECTORY = "isDirectory"
    const val LAST_MODIFIED = "lastModified"
    const val SIZE = "size"
}

internal object ColumnKeys {
    const val URIS = "uris"
    const val NAMES = "names"
    const val DIRECTORIES = "directories"
    const val LAST_MODIFIED = "lastModified"
    const val SIZES = "sizes"
    const val FOLDERS = "folders"
}

internal object RootKeys {
    const val NAME = "name"
    const val PATH = "path"
}

internal object AttachmentKeys {
    const val FILES = "files"
    const val ID = "id"
    const val URI = "uri"
    const val FOLDER = "folder"
    const val FILENAME = "filename"
    const val NAME = "name"
    const val EXTENSION = "extension"
    const val KIND = "kind"
    const val MIME_TYPE = "mimeType"
    const val LOCATION = "location"
    const val FOLDER_NAME = "folderName"
}

internal object LinkKeys {
    const val RENAMES = "renames"
    const val REWRITTEN = "rewritten"
    const val FROM = "from"
    const val TO = "to"
    const val KEY = "key"
    const val PATH = "path"
    const val TITLE = "title"
}

object RetargetKeys {
    const val PATH = "path"
    const val TEXT = "text"
    const val MODIFIED = "modified"
}

object LocalizedBodyKeys {
    const val TEXT = "text"
    const val URIS = "uris"
}
