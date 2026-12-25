package com.monospace.notes.repository

import uniffi.engine.BlockIndexReport
import uniffi.engine.HeadingReport
import uniffi.engine.scanNoteBlocks
import java.io.File
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.charset.CodingErrorAction

internal sealed interface BlockScan {
    data class Scanned(val size: Long, val modified: Long, val index: BlockIndexReport) : BlockScan
    data class Failed(val problem: ReadProblem) : BlockScan
}

internal fun scanBlocks(
    file: File,
    targetBytes: Long,
    maxBytes: Long,
    scanner: (String, ULong, ULong) -> BlockIndexReport = ::scanNoteBlocks
): BlockScan {
    val size = file.length()
    val modified = file.lastModified()

    return when (val read = readText(file)) {
        is TextRead.Failed -> BlockScan.Failed(read.problem)

        is TextRead.Text -> BlockScan.Scanned(
            size,
            modified,
            scanner(read.value, targetBytes.toULong(), maxBytes.toULong())
        )
    }
}

internal fun readRange(file: File, start: Long, end: Long, expectedSize: Long): String? {
    if (start < 0 || end < start || end - start > MAX_NOTE_READ_BYTES) return null

    return runCatching {
        RandomAccessFile(file, "r").use { source ->
            if (source.length() != expectedSize || end > expectedSize) return null

            val bytes = ByteArray((end - start).toInt())
            source.seek(start)
            source.readFully(bytes)
            Charsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(bytes))
                .toString()
        }
    }.getOrNull()
}

internal fun blockScanToMap(scan: BlockScan): Map<String, Any?> = when (scan) {
    is BlockScan.Failed -> mapOf(BlockKeys.PROBLEM to scan.problem.code)

    is BlockScan.Scanned -> mapOf(BlockKeys.SIZE to scan.size, BlockKeys.MODIFIED to scan.modified) +
        blockIndexToMap(scan.index)
}

internal fun blockIndexToMap(index: BlockIndexReport): Map<String, Any?> = mapOf(
    BlockKeys.BODY_START to index.bodyStart.toLong(),
    BlockKeys.BLOCKS to index.blocks.map {
        mapOf(
            BlockKeys.START to it.start.toLong(),
            BlockKeys.END to it.end.toLong(),
            BlockKeys.FIRST_LINE to it.firstLine.toLong(),
            BlockKeys.LINE_COUNT to it.lineCount.toLong(),
            BlockKeys.FORCED to it.forced,
            BlockKeys.FOOTNOTES to it.footnotes.map { used ->
                mapOf(BlockKeys.INDEX to used.index.toLong(), BlockKeys.BEFORE to used.before.toLong())
            }
        )
    },
    BlockKeys.DEFINITIONS to index.definitions.map {
        mapOf(
            BlockKeys.FOOTNOTE to it.footnote,
            BlockKeys.START to it.start.toLong(),
            BlockKeys.END to it.end.toLong()
        )
    },
    BlockKeys.FOOTNOTES to index.footnotes.map {
        mapOf(
            BlockKeys.LABEL to it.label,
            BlockKeys.REFERENCES to it.references.toLong(),
            BlockKeys.FIRST_BLOCK to it.firstBlock.toLong()
        )
    },
    BlockKeys.HEADINGS to index.headings.map {
        mapOf(
            BlockKeys.LEVEL to it.level.toLong(),
            BlockKeys.TEXT to it.text,
            BlockKeys.BLOCK to it.block.toLong()
        )
    }
)

internal fun headingsToMaps(headings: List<HeadingReport>): List<Map<String, Any>> = headings.map {
    mapOf(BlockKeys.LEVEL to it.level.toLong(), BlockKeys.TEXT to it.text)
}
