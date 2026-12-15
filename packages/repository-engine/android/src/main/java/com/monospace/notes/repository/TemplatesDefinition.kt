package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.TemplateReport
import uniffi.engine.TemplateSaveRequest
import uniffi.engine.adjacentDailyTitle
import uniffi.engine.checkTitleFormat
import uniffi.engine.formatDate
import uniffi.engine.renderTemplate
import uniffi.engine.saveTemplate
import uniffi.engine.splitTitlePath

internal fun ModuleDefinitionBuilder.defineTemplates(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("saveTemplate") Coroutine
        {
                repositoryId: String,
                folderPath: String,
                filename: String,
                title: String?,
                text: String
            ->
            withContext(Dispatchers.IO) {
                val report = saveTemplate(
                    filesOf(repositoryId),
                    versionsFor(repositoryId),
                    stateFor(repositoryId),
                    sinkOf(repositoryId, folderPath),
                    TemplateSaveRequest(folderPath, filename, title, text)
                )

                templateReportToMap(report)
            }
        }

    Function("renderTemplate") {
            content: String,
            title: String,
            moment: List<Int>,
            language: String,
            dateFormat: String,
            timeFormat: String
        ->
        renderTemplate(content, title, moment, language, dateFormat, timeFormat)
    }

    Function("formatDate") { moment: List<Int>, language: String, pattern: String, fallback: String ->
        formatDate(moment, language, pattern, fallback)
    }

    Function("adjacentDailyTitle") {
            titles: List<String>,
            current: String,
            pattern: String,
            previous: Boolean,
            language: String
        ->
        adjacentDailyTitle(titles, current, pattern, previous, language)
    }

    Function("splitTitlePath") { formatted: String -> splitTitlePath(formatted) }

    Function("checkTitleFormat") { pattern: String, language: String ->
        checkTitleFormat(pattern, language)
    }
}

private fun templateReportToMap(report: TemplateReport): Map<String, Any> = when (report) {
    is TemplateReport.Saved -> mapOf(
        LifecycleKeys.STATUS to LifecycleKeys.SAVED,
        LifecycleKeys.FILENAME to report.filename,
        LifecycleKeys.PATH to report.path,
        LifecycleKeys.MODIFIED to report.modified
    )

    is TemplateReport.DuplicateTitle -> mapOf(LifecycleKeys.STATUS to LifecycleKeys.DUPLICATE_TITLE)

    is TemplateReport.Missing -> mapOf(SaveKeys.STATUS to SaveKeys.MISSING)
}
