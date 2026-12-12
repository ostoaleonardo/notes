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
            names: List<String>,
            dateFormat: String,
            timeFormat: String
        ->
        renderTemplate(content, title, moment, names, dateFormat, timeFormat)
    }

    Function("formatDate") { moment: List<Int>, names: List<String>, pattern: String, fallback: String ->
        formatDate(moment, names, pattern, fallback)
    }

    Function("adjacentDailyTitle") {
            titles: List<String>,
            current: String,
            pattern: String,
            previous: Boolean,
            names: List<String>
        ->
        adjacentDailyTitle(titles, current, pattern, previous, names)
    }

    Function("splitTitlePath") { formatted: String -> splitTitlePath(formatted) }

    Function("checkTitleFormat") { pattern: String -> checkTitleFormat(pattern) }
}
