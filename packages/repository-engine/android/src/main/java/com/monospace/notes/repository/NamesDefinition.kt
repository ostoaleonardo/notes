package com.monospace.notes.repository

import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import uniffi.engine.NoteFieldsRequest
import uniffi.engine.NotePartsRecord
import uniffi.engine.composeNote
import uniffi.engine.decomposeNote
import uniffi.engine.hasLinkBreakingChars
import uniffi.engine.mergeNote
import uniffi.engine.sanitizeFilename
import uniffi.engine.titleTaken
import uniffi.engine.uniqueFilename

internal fun ModuleDefinitionBuilder.defineNames(runtime: RepositoryRuntime) = with(runtime) {
    Function("sanitizeFilename") { title: String, extension: String ->
        sanitizeFilename(title, extension)
    }

    Function("uniqueFilename") { existing: List<String>, stem: String, extension: String, current: String? ->
        uniqueFilename(existing, stem, extension, current)
    }

    Function("composeNote") {
            tags: List<String>,
            propertiesJson: String,
            invalidFrontmatter: String?,
            rawFrontmatter: String?,
            body: String
        ->
        composeNote(NoteFieldsRequest(tags, propertiesJson, invalidFrontmatter, rawFrontmatter), body)
    }

    Function("decomposeNote") { content: String ->
        decomposeNoteToMap(decomposeNote(content))
    }

    Function("hasLinkBreakingChars") { title: String ->
        hasLinkBreakingChars(title)
    }

    Function("titleTaken") { existing: List<String>, title: String, current: String? ->
        titleTaken(existing, title, current)
    }

    Function("mergeNote") { base: Map<String, Any?>, mine: Map<String, Any?>, theirs: Map<String, Any?> ->
        mergeReportToMap(mergeNote(notePartsOf(base), notePartsOf(mine), notePartsOf(theirs)))
    }
}
