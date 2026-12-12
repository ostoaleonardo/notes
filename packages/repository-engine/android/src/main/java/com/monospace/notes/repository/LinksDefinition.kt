package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.EmbedSource
import uniffi.engine.HeadingRename
import uniffi.engine.LinkNote
import uniffi.engine.linkNoteMentions
import uniffi.engine.renameLinksInBodies

internal fun ModuleDefinitionBuilder.defineLinks(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("findBacklinks") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                targetPath: String
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId).backlinks(rootOf(repositoryId), targetPath, overlay)
            }
        }

    AsyncFunction("findMentions") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                targetPath: String
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId).mentions(rootOf(repositoryId), targetPath, overlay)
            }
        }

    AsyncFunction("resolveLinks") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                selfPath: String?,
                texts: List<String>
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId).resolveLinks(overlay, selfPath, texts).map {
                    mapOf("path" to it.path, "target" to it.target, "anchor" to it.anchor)
                }
            }
        }

    AsyncFunction("planHeadingRenames") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                previous: String,
                next: String,
                path: String
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }
                val plan = engine(repositoryId).planHeadingRenames(previous, next, path, overlay)

                mapOf(
                    LinkKeys.RENAMES to plan.renames.map {
                        mapOf(LinkKeys.FROM to it.from, LinkKeys.TO to it.to)
                    },
                    LinkKeys.REWRITTEN to plan.rewritten
                )
            }
        }

    AsyncFunction("renameHeadingLinksInBodies") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                targetPath: String,
                renames: List<List<String>>,
                bodies: List<String>,
                bodyPaths: List<String>
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }
                val headingRenames = renames.map { HeadingRename(it[0], it[1]) }

                engine(repositoryId).renameHeadingLinksInBodies(targetPath, headingRenames, bodies, bodyPaths, overlay)
            }
        }

    AsyncFunction("outgoingLinks") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                content: String,
                selfPath: String
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId).outgoingLinks(content, selfPath, overlay).map {
                    mapOf(LinkKeys.KEY to it.key, LinkKeys.PATH to it.path, LinkKeys.TITLE to it.title)
                }
            }
        }

    AsyncFunction("embedSources") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                selfPath: String?,
                texts: List<String>
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId)
                    .embedSources(rootOf(repositoryId), overlay, selfPath, texts)
                    .map { it?.toMap() }
            }
        }

    AsyncFunction("collectEmbeds") Coroutine
        {
                repositoryId: String,
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                selfPath: String?,
                text: String
            ->
            withContext(Dispatchers.IO) {
                val overlay = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                engine(repositoryId)
                    .collectEmbeds(rootOf(repositoryId), overlay, selfPath, text)
                    .map { it.toMap() }
            }
        }

    AsyncFunction("linkMentions") Coroutine { text: String, title: String, aliases: List<String> ->
        withContext(Dispatchers.Default) { linkNoteMentions(text, LinkNote("", title, aliases)) }
    }

    AsyncFunction("renameLinksInBodies") Coroutine
        {
                titles: List<String>,
                aliases: List<List<String>>,
                paths: List<String>,
                folders: Map<String, String>,
                resolveFolders: Map<String, String>?,
                targetPath: String,
                newTitle: String,
                bodies: List<String>
            ->
            withContext(Dispatchers.Default) {
                val notes = paths.indices.map { LinkNote(paths[it], titles[it], aliases[it]) }

                renameLinksInBodies(notes, folders, resolveFolders, targetPath, newTitle, bodies)
            }
        }
}

private fun EmbedSource.toMap() = mapOf(
    "target" to target,
    "path" to path,
    "title" to title,
    "anchor" to anchor,
    "text" to text
)
