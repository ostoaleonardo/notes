package com.monospace.notes.repository

import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.ModuleDefinitionBuilder
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import uniffi.engine.ConnectionCard
import uniffi.engine.ConnectionEntity
import uniffi.engine.ConnectionFile
import uniffi.engine.ConnectionSatellite
import uniffi.engine.ConnectionSection

private fun ConnectionCard.toMap() = mapOf(
    ConnectionKeys.KIND to kind,
    ConnectionKeys.ID to id,
    ConnectionKeys.TITLE to title,
    ConnectionKeys.CAPTION_KIND to captionKind,
    ConnectionKeys.CAPTION to caption,
    ConnectionKeys.COUNT to count.toInt()
)

private fun List<ConnectionCard>.toColumns() = mapOf(
    ConnectionKeys.KINDS to map { it.kind },
    ConnectionKeys.IDS to map { it.id },
    ConnectionKeys.TITLES to map { it.title },
    ConnectionKeys.CAPTION_KINDS to map { it.captionKind },
    ConnectionKeys.CAPTIONS to map { it.caption },
    ConnectionKeys.COUNTS to map { it.count.toInt() }
)

private fun ConnectionSection.toMap() =
    mapOf(ConnectionKeys.KEY to key, ConnectionKeys.CARDS to cards.map { it.toMap() })

private fun ConnectionSatellite.toMap() = mapOf(
    ConnectionKeys.CARD to card.toMap(),
    ConnectionKeys.RELATION to relation
)

private fun entities(kinds: List<String>, ids: List<String>) = ids.indices.map {
    ConnectionEntity(kinds[it], ids[it])
}

internal fun ModuleDefinitionBuilder.defineConnections(runtime: RepositoryRuntime) = with(runtime) {
    AsyncFunction("connectionsSetContext") Coroutine
        {
                repositoryId: String,
                rootName: String,
                ids: List<String>,
                filenames: List<String>,
                folders: List<String>
            ->
            withContext(Dispatchers.IO) {
                val files = ids.indices.map { ConnectionFile(ids[it], filenames[it], folders[it]) }

                engine(repositoryId).connectionsSetContext(rootName, files).toLong()
            }
        }

    AsyncFunction("connectionCards") Coroutine
        { repositoryId: String, kinds: List<String>, ids: List<String> ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).connectionCards(entities(kinds, ids)).map { it.toMap() }
            }
        }

    AsyncFunction("connectionRelations") Coroutine
        { repositoryId: String, kind: String, id: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).connectionRelations(ConnectionEntity(kind, id)).map {
                    it.toMap()
                }
            }
        }

    AsyncFunction("connectionSatellites") Coroutine
        { repositoryId: String, kind: String, id: String, page: Int, size: Int ->
            withContext(Dispatchers.IO) {
                val found = engine(repositoryId).connectionSatellites(
                    ConnectionEntity(kind, id),
                    page.toUInt(),
                    size.toUInt()
                )

                mapOf(
                    ConnectionKeys.ITEMS to found.items.map { it.toMap() },
                    ConnectionKeys.TOTAL to found.total.toInt(),
                    ConnectionKeys.PAGE to found.page.toInt()
                )
            }
        }

    AsyncFunction("connectionOriginOptions") Coroutine
        { repositoryId: String, kind: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).connectionOriginOptions(kind).toColumns()
            }
        }

    AsyncFunction("connectionSummary") Coroutine
        { repositoryId: String ->
            withContext(Dispatchers.IO) {
                val summary = engine(repositoryId).connectionSummary()

                mapOf(
                    ConnectionKeys.TOTAL to summary.total.toInt(),
                    ConnectionKeys.CONNECTED to summary.connected.toInt(),
                    ConnectionKeys.PERCENT to summary.percent.toInt(),
                    ConnectionKeys.BROKEN_NOTES to summary.brokenNotes.toInt(),
                    ConnectionKeys.ORPHANS to summary.orphans.toInt(),
                    ConnectionKeys.UNRESOLVED to summary.unresolved.toInt()
                )
            }
        }

    AsyncFunction("connectionPending") Coroutine
        { repositoryId: String, tab: String ->
            withContext(Dispatchers.IO) {
                engine(repositoryId).connectionPending(tab).toColumns()
            }
        }
}
