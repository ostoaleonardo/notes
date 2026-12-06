package com.monospace.notes.repository

import android.content.Context
import android.net.Uri
import android.provider.DocumentsContract

internal fun documentUriOf(context: Context, rootUri: String, path: String): String {
    val root = Uri.parse(rootUri)
    val documentId = if (path.isEmpty()) {
        documentIdOf(context, root)
    } else {
        documentIdOf(context, root) + PATH_SEPARATOR + path
    }

    return DocumentsContract.buildDocumentUriUsingTree(root, documentId).toString()
}

internal fun joinPath(folderPath: String, filename: String): String =
    if (folderPath.isEmpty()) filename else folderPath + PATH_SEPARATOR + filename
