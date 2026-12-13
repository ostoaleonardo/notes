package com.monospace.notes.repository

import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import uniffi.engine.adjacentDailyTitle
import uniffi.engine.checkTitleFormat
import uniffi.engine.formatDate
import uniffi.engine.renderTemplate
import uniffi.engine.splitTitlePath

internal fun ModuleDefinitionBuilder.defineTemplates() {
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
