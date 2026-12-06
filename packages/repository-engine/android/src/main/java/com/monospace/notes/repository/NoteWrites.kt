package com.monospace.notes.repository

import uniffi.engine.DecomposeReport
import uniffi.engine.FsNoteSink
import uniffi.engine.MergeReport
import uniffi.engine.MoveReport
import uniffi.engine.NotePartsRecord
import uniffi.engine.NoteSink
import uniffi.engine.SaveReport

internal fun noteSinkFor(rootPath: String, folderPath: String): NoteSink =
    FsNoteSink(rootFile(rootPath, folderPath).path)

internal fun saveReportToMap(report: SaveReport): Map<String, Any> = when (report) {
    is SaveReport.Saved -> mapOf(
        SaveKeys.STATUS to SaveKeys.SAVED,
        SaveKeys.MODIFIED to report.stamp.modified,
        SaveKeys.SIZE to report.stamp.size
    )

    is SaveReport.Conflict -> mapOf(SaveKeys.STATUS to SaveKeys.CONFLICT, SaveKeys.DISK_MODIFIED to report.diskModified)

    is SaveReport.Missing -> mapOf(SaveKeys.STATUS to SaveKeys.MISSING)

    is SaveReport.Failed -> mapOf(SaveKeys.STATUS to SaveKeys.FAILED)
}

@Suppress("UNCHECKED_CAST")
internal fun notePartsOf(map: Map<String, Any?>) = NotePartsRecord(
    map[DecomposedKeys.BODY] as String,
    map[DecomposedKeys.TAGS] as List<String>,
    map[DecomposedKeys.PROPERTIES_JSON] as String,
    map[DecomposedKeys.RAW_FRONTMATTER] as String?,
    map[DecomposedKeys.INVALID_FRONTMATTER] as String?
)

internal fun mergeReportToMap(report: MergeReport): Map<String, Any?> = mapOf(
    DecomposedKeys.BODY to report.parts.body,
    DecomposedKeys.TAGS to report.parts.tags,
    DecomposedKeys.PROPERTIES_JSON to report.parts.propertiesJson,
    DecomposedKeys.RAW_FRONTMATTER to report.parts.rawFrontmatter,
    DecomposedKeys.INVALID_FRONTMATTER to report.parts.invalidFrontmatter,
    MergeKeys.LOST_TEXT to report.lostText
)

internal fun decomposeNoteToMap(parts: DecomposeReport): Map<String, Any?> = mapOf(
    DecomposedKeys.BODY to parts.body,
    DecomposedKeys.TAGS to parts.tags,
    DecomposedKeys.PROPERTIES_JSON to parts.propertiesJson,
    DecomposedKeys.INVALID_FRONTMATTER to parts.invalidFrontmatter,
    DecomposedKeys.RAW_FRONTMATTER to parts.rawFrontmatter
)

internal fun moveReportToMap(report: MoveReport): Map<String, Any> = when (report) {
    is MoveReport.Moved -> mapOf(
        MoveKeys.STATUS to MoveKeys.MOVED,
        MoveKeys.MODIFIED to report.stamp.modified,
        MoveKeys.SIZE to report.stamp.size
    )

    is MoveReport.TargetExists -> mapOf(MoveKeys.STATUS to MoveKeys.TARGET_EXISTS)

    is MoveReport.SourceMissing -> mapOf(MoveKeys.STATUS to MoveKeys.SOURCE_MISSING)
}
