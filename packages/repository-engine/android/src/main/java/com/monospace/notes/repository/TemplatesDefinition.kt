package com.monospace.notes.repository

import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import uniffi.engine.checkTitleFormat
import uniffi.engine.formatDate
import uniffi.engine.renderTemplate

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

    Function("checkTitleFormat") { pattern: String -> checkTitleFormat(pattern) }
}
