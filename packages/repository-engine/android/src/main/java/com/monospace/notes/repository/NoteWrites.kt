package com.monospace.notes.repository

import org.json.JSONObject
import uniffi.engine.CreateReport
import uniffi.engine.DecomposeReport
import uniffi.engine.MergeReport
import uniffi.engine.MoveReport
import uniffi.engine.NotePartsRecord
import uniffi.engine.PlanReport
import uniffi.engine.SaveReport
import uniffi.engine.UpdateNoteRequest
import uniffi.engine.UpdatePlanRecord
import uniffi.engine.UpdateReport
import uniffi.engine.VersionLimitsRecord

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

private fun notePartsToMap(parts: NotePartsRecord): Map<String, Any?> = mapOf(
    DecomposedKeys.BODY to parts.body,
    DecomposedKeys.TAGS to parts.tags,
    DecomposedKeys.PROPERTIES_JSON to parts.propertiesJson,
    DecomposedKeys.RAW_FRONTMATTER to parts.rawFrontmatter,
    DecomposedKeys.INVALID_FRONTMATTER to parts.invalidFrontmatter
)

internal fun planReportToMap(report: PlanReport): Map<String, Any?> = when (report) {
    is PlanReport.Planned -> mapOf(
        LifecycleKeys.STATUS to LifecycleKeys.PLANNED,
        LifecycleKeys.FILENAME to report.plan.filename,
        LifecycleKeys.PATH to report.plan.path,
        LifecycleKeys.RENAMED to report.plan.renamed,
        LifecycleKeys.MODIFIED to report.plan.modified?.toDouble()
    )

    is PlanReport.DuplicateTitle -> mapOf(LifecycleKeys.STATUS to LifecycleKeys.DUPLICATE_TITLE)
}

internal fun createReportToMap(report: CreateReport): Map<String, Any?> = mapOf(
    LifecycleKeys.FILENAME to report.filename,
    LifecycleKeys.PATH to report.path,
    LifecycleKeys.SAVED to saveReportToMap(report.saved)
)

internal fun updateReportToMap(report: UpdateReport): Map<String, Any?> = mapOf(
    LifecycleKeys.SAVED to saveReportToMap(report.saved),
    LifecycleKeys.MERGED to report.merged?.let(::notePartsToMap),
    LifecycleKeys.KEPT_VERSION_FAILED to report.keptVersionFailed
)

private fun JSONObject.stringOrNull(key: String): String? = if (isNull(key)) null else getString(key)

private fun JSONObject.longOrNull(key: String): Long? = if (isNull(key)) null else getLong(key)

private fun notePartsOf(json: JSONObject) = NotePartsRecord(
    json.getString(DecomposedKeys.BODY),
    json.getJSONArray(DecomposedKeys.TAGS).let { tags -> List(tags.length()) { tags.getString(it) } },
    json.getString(DecomposedKeys.PROPERTIES_JSON),
    json.stringOrNull(DecomposedKeys.RAW_FRONTMATTER),
    json.stringOrNull(DecomposedKeys.INVALID_FRONTMATTER)
)

internal fun updateRequestOf(source: String): UpdateNoteRequest {
    val json = JSONObject(source)
    val plan = json.getJSONObject(LifecycleKeys.PLAN)

    return UpdateNoteRequest(
        json.getString(LifecycleKeys.FOLDER_PATH),
        json.getString(LifecycleKeys.PREVIOUS_FILENAME),
        json.getString(LifecycleKeys.PREVIOUS_TITLE),
        json.longOrNull(LifecycleKeys.KNOWN_MODIFIED),
        UpdatePlanRecord(
            plan.getString(LifecycleKeys.FILENAME),
            plan.getString(LifecycleKeys.PATH),
            plan.getBoolean(LifecycleKeys.RENAMED),
            plan.longOrNull(LifecycleKeys.MODIFIED)
        ),
        notePartsOf(json.getJSONObject(LifecycleKeys.DRAFT)),
        notePartsOf(json.getJSONObject(LifecycleKeys.ORIGINAL)),
        json.getBoolean(LifecycleKeys.HAS_BASE),
        VersionLimitsRecord(
            if (json.isNull(LifecycleKeys.MAX_VERSIONS)) null else json.getInt(LifecycleKeys.MAX_VERSIONS).toUInt(),
            json.longOrNull(LifecycleKeys.MAX_AGE_MS)
        )
    )
}
