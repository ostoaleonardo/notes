# Kotlin layer

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Pieces](#pieces)
- [One engine per repository](#one-engine-per-repository)
- [Two ways to reach files](#two-ways-to-reach-files)
- [From a path to a document](#from-a-path-to-a-document)
- [Concurrency](#concurrency)
- [Tests](#tests)
- [uniffi adapter](#uniffi-adapter)
<!-- /toc -->

The Android side: `packages/repository-engine/android`. It is the only code that knows about Android files. It receives calls from JavaScript ([Kotlin module API](kotlin-module-api.md)), prepares what the engine needs and calls the [Rust engine](rust-engine.md) through generated bindings.

```mermaid
flowchart LR
    A["JS call"] --> B["Module definitions"]
    B --> C["Runtime"]
    C --> D["Rust engine"]
    C --> E[("Android files")]
```

## Pieces

| File | What it does |
|---|---|
| `RepositoryEngineModule.kt` | Declares the Expo module `RepositoryEngine` and plugs in the areas below. |
| `*Definition.kt` | One file per area, each declaring its functions: `StorageDefinition` (listing and reading), `FilesDefinition` (write, delete and create files and folders by path), `IndexDefinition`, `NotesDefinition` (save, rename, move, trash), `LinksDefinition`, `VersionsDefinition`, `StateDefinition` (`.notes/` files), `NamesDefinition`, `SearchDefinition`. |
| `RepositoryRuntime.kt` | Shared state of all areas: the Android context, one engine per repository, the version and state stores, the open searches, the index lock and the read thread pool. |
| `EngineBridge.kt` | Opens an engine for a repository and converts values between Expo and the engine (SQL parameters, query results, note lists). |
| `RepositoryIndexer.kt` | Runs a sync of one folder over its real directory. |
| `NoteWrites.kt` | Opens the note writer of a folder and turns engine results into maps for JavaScript. |
| `RepositorySearch.kt` | Keeps open searches by id and reads note text for them. |
| `StorageAccess.kt` | Lists folders, reads files, lists storage volumes and subfolders for the folder picker, converts an old tree uri to a path and handles the all-files permission. |
| `*Constants.kt` | Names of result fields and fixed values. |

## One engine per repository

`RepositoryRuntime.engine(repositoryId)` opens (once) the engine on `files/SQLite/repository-index-<repositoryId>.db`, using the device language to sort titles. Every call names its repository; nothing is "active" on this side. `removeEngine` closes it and deletes the database files when a repository is forgotten.

## Files are reached by path

The app requires all-files access, so every repository is a real directory. `rootPath` is its absolute path (for example `/storage/emulated/0/Documents/notes`). A note or folder is `rootFile(rootOf(repositoryId), path)`, where `rootOf` reads the registry filled by `openRepository`. The engine's own `std::fs` implementations (`FsNoteSink`, `FsRepositoryHandle`, and `syncDirectory` for indexing) do the work; Kotlin only lists, reads in parallel and copies picked files.

The only Android location left is `pathFromTreeUri`, which turns the tree uri stored by older versions into a path once, when the repositories are loaded.

## Concurrency

- `indexLock` (a mutex) makes the operations that change the index run one at a time: `indexRepository`, `listIndexedNotes`, `deleteFolderIndex`, `markNotesStale`, `renameFolder`, `removeFolder`, `trashNote`, `moveNote`, `removeRepositoryIndex`. Saving one note and reading do not take it.
- Reads of many files run on a pool limited to 16 parallel tasks (`READ_PARALLELISM`).
- Version and state stores are created once per repository, and serialize their own writes.

## Tests

```bash
./gradlew :repository-engine:testDebugUnitTest -x lint -PreactNativeArchitectures=arm64-v8a
```

Robolectric tests over temporary directories.

## uniffi adapter

Exports `Engine` and the free functions to Kotlin, plus the traits Kotlin implements (`NoteReader`, `NoteSource`, `NoteSink`, `RepositoryFiles`, `ProgressListener`) and the objects `FsNoteSink`, `FsRepositoryHandle` and `VersionsHandle`. Errors map one to one to `EngineError`. `RepositoryFiles` there also carries the repository operations, so one Kotlin class serves history and folder operations.

Types follow one naming rule:

| Suffix | Meaning | Examples |
|---|---|---|
| `*Request` | Kotlin builds it to call Rust | `SaveRequest`, `MoveRequest`, `RenameRequest`, `VersionRequest`, `NoteFieldsRequest` |
| `*Report` | Rust returns it | `SaveReport`, `MoveReport`, `QueryReport`, `NoteRefsReport`, `DecomposeReport`, `SearchStepReport` |
| `*Handle` | an object with a lifetime | `SearchHandle`, `WarmHandle`, `VersionsHandle`, `FsRepositoryHandle` |

Core types exported as they are keep their name (`LinkNote`, `SourceFile`, `FileStamp`, `SyncStats`, `IndexedNotes`, `DirEntry`, `MoveResult`). Engine methods are split by area (`sync.rs`, `notes.rs`, `ops.rs`, `index.rs`, `search.rs`); free functions live in `names.rs` and `links.rs`.

The index-changing operations (`indexRepository`, `listIndexedNotes`, `deleteFolderIndex`, `markNotesStale`, `renameFolder`, `removeFolder`, `trashNote`, `moveNote`) run under one lock in Kotlin so they do not interleave. The engines and version stores are created once per process.

<!-- nav -->
---

← [Kotlin module API (`repository-engine`)](kotlin-module-api.md) · [Documentation](README.md) · [Rust engine API](rust-engine.md) →
<!-- /nav -->
