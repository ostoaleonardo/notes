package com.monospace.notes.repository

internal const val INDEX_DATABASE_PREFIX = "repository-index-"
internal const val INDEX_DATABASE_SUFFIX = ".db"
internal val INDEX_DATABASE_EXTRAS = listOf("-wal", "-shm")
internal const val INDEX_PROGRESS_EVENT = "onIndexProgress"
internal const val INDEX_BATCH_SIZE = 500
internal const val PIPELINE_DEPTH = 1
internal const val NANOS_PER_MILLI = 1_000_000L

internal object ProgressKeys {
    const val REPOSITORY_ID = "repositoryId"
    const val FOLDER_PATH = "folderPath"
    const val DONE = "done"
    const val TOTAL = "total"
}

internal object StatsKeys {
    const val TOTAL = "total"
    const val ADDED = "added"
    const val UPDATED = "updated"
    const val REMOVED = "removed"
    const val UNCHANGED = "unchanged"
    const val UNREADABLE = "unreadable"
    const val SCAN_MS = "scanMs"
    const val READ_PARSE_MS = "readParseMs"
    const val WRITE_MS = "writeMs"
}

internal object QueryKeys {
    const val COLUMNS = "columns"
    const val VALUES = "values"
}

internal object IndexedKeys {
    const val FOLDER_PATHS = "folderPaths"
    const val FILENAMES = "filenames"
    const val MODIFIED = "modified"
}

internal object SaveKeys {
    const val STATUS = "status"
    const val MODIFIED = "modified"
    const val SIZE = "size"
    const val DISK_MODIFIED = "diskModified"
    const val SAVED = "saved"
    const val CONFLICT = "conflict"
    const val MISSING = "missing"
    const val FAILED = "failed"
}

internal object DecomposedKeys {
    const val BODY = "body"
    const val TAGS = "tags"
    const val PROPERTIES_JSON = "propertiesJson"
    const val INVALID_FRONTMATTER = "invalidFrontmatter"
    const val RAW_FRONTMATTER = "rawFrontmatter"
}

internal object NewRepositoryKeys {
    const val ID = "id"
    const val CREATED_AT = "createdAt"
}

internal object LifecycleKeys {
    const val STATUS = "status"
    const val PLANNED = "planned"
    const val DUPLICATE_TITLE = "duplicateTitle"
    const val FILENAME = "filename"
    const val PATH = "path"
    const val RENAMED = "renamed"
    const val MODIFIED = "modified"
    const val SAVED = "saved"
    const val MERGED = "merged"
    const val KEPT_VERSION_FAILED = "keptVersionFailed"
    const val FOLDER_PATH = "folderPath"
    const val PREVIOUS_FILENAME = "previousFilename"
    const val PREVIOUS_TITLE = "previousTitle"
    const val KNOWN_MODIFIED = "knownModified"
    const val PLAN = "plan"
    const val DRAFT = "draft"
    const val ORIGINAL = "original"
    const val HAS_BASE = "hasBase"
    const val MAX_VERSIONS = "maxVersions"
    const val MAX_AGE_MS = "maxAgeMs"
}

internal object MergeKeys {
    const val LOST_TEXT = "lostText"
}

internal const val WRITE_ATTEMPTS = 3
internal const val MARKDOWN_MIME_TYPE = "text/markdown"
internal const val WRITE_TRUNCATE_MODE = "wt"
internal const val DEFAULT_ATTACHMENT_MIME_TYPE = "image/jpeg"

internal const val REPOSITORY_JSON_MIME = "application/json"

internal object MoveKeys {
    const val STATUS = "status"
    const val MODIFIED = "modified"
    const val SIZE = "size"
    const val MOVED = "moved"
    const val TARGET_EXISTS = "targetExists"
    const val SOURCE_MISSING = "sourceMissing"
}

internal object RenamedKeys {
    const val PATH = "path"
}

internal object ConnectionKeys {
    const val KIND = "kind"
    const val ID = "id"
    const val TITLE = "title"
    const val CAPTION_KIND = "captionKind"
    const val CAPTION = "caption"
    const val COUNT = "count"
    const val KINDS = "kinds"
    const val ITEMS = "items"
    const val PAGE = "page"
    const val IDS = "ids"
    const val TITLES = "titles"
    const val CAPTION_KINDS = "captionKinds"
    const val CAPTIONS = "captions"
    const val COUNTS = "counts"
    const val KEY = "key"
    const val CARDS = "cards"
    const val CARD = "card"
    const val RELATION = "relation"
    const val TOTAL = "total"
    const val CONNECTED = "connected"
    const val PERCENT = "percent"
    const val BROKEN_NOTES = "brokenNotes"
    const val ORPHANS = "orphans"
    const val UNRESOLVED = "unresolved"
}
