package com.monospace.notes.repository

import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import uniffi.engine.decodeAttachmentPath
import uniffi.engine.encodeAttachmentPath
import uniffi.engine.findAttachmentIndex
import uniffi.engine.resolveAttachmentTarget
import uniffi.engine.sanitizeAttachmentFolder

internal fun ModuleDefinitionBuilder.defineAttachments() {
    Function("sanitizeAttachmentFolder") { name: String -> sanitizeAttachmentFolder(name) }

    Function("decodeAttachmentPath") { path: String ->
        val setting = decodeAttachmentPath(path)

        mapOf(AttachmentKeys.LOCATION to setting.location, AttachmentKeys.FOLDER_NAME to setting.folderName)
    }

    Function("encodeAttachmentPath") { location: String, folderName: String ->
        encodeAttachmentPath(location, folderName)
    }

    Function("resolveAttachmentTarget") { location: String, folderName: String, noteFolder: String ->
        resolveAttachmentTarget(location, folderName, noteFolder)
    }

    Function("findAttachmentIndex") { folders: List<String>, filenames: List<String>, target: String ->
        findAttachmentIndex(folders, filenames, target)?.toInt()
    }
}
