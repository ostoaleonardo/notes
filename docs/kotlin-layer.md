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
| `RepositoryIndexer.kt` | Runs a sync, choosing direct files or Android's document API. |
| `NoteWrites.kt`, `RepositoryMoves.kt` | Writing notes and moving files and folders through Android's document API; turn engine results into maps for JavaScript. |
| `RepositoryProvider.kt` | `ProviderRepository`: small files and folders by path (history, `.notes/` state, folder operations). |
| `RepositorySearch.kt` | Keeps open searches by id and reads note text for them. |
| `StorageAccess.kt` | Lists folders, finds children, reads files and handles the all-files permission. |
| `NoteLocations.kt` | `documentUriOf` and `joinPath`. |
| `*Constants.kt` | Names of result fields and fixed values. |

## One engine per repository

`RepositoryRuntime.engine(repositoryId)` opens (once) the engine on `files/SQLite/repository-index-<repositoryId>.db`, using the device language to sort titles. Every call names its repository; nothing is "active" on this side. `removeEngine` closes it and deletes the database files when a repository is forgotten.

## Two ways to reach files

Android offers two ways, and the layer picks one for each call:

| Mode | When | How |
|---|---|---|
| Direct files | The user granted all-files access | Rust `std::fs` implementations (`FsSource`, `FsNoteSink`, `FsRepositoryHandle`). Fast. |
| Documents API (SAF) | Otherwise | Kotlin implements the engine's traits: `ProviderNoteSource`, `ProviderNoteSink`, `ProviderRepository`. About ten times slower to scan and read. |

`directNotesTarget(context, uri)` decides: if the location maps to a real path the app may use, it returns it and the direct classes are used.

## From a path to a document

The engine only knows paths such as `Work/2026/Plan.md`. Android needs a document location. `documentUriOf(context, rootPath, path)` builds it: the id of the repository root plus `/` plus the path, as a tree document location. The index never stores these; they are computed when a file is read or written.

Example: root `content://…/tree/primary%3ADocuments%2Fnotes`, path `Work/Plan.md` gives a document location for `primary:Documents/notes/Work/Plan.md`.

## Concurrency

- `indexLock` (a mutex) makes the operations that change the index run one at a time: `indexRepository`, `listIndexedNotes`, `deleteFolderIndex`, `markNotesStale`, `renameFolder`, `removeFolder`, `trashNote`, `moveNote`, `removeRepositoryIndex`. Saving one note and reading do not take it.
- Reads of many files run on a pool limited to 16 parallel tasks (`READ_PARALLELISM`).
- Version and state stores are created once per repository and access mode, and serialize their own writes.

## Tests

```bash
./gradlew :repository-engine:testDebugUnitTest -x lint -PreactNativeArchitectures=arm64-v8a
```

Robolectric tests against a fake in-memory documents provider (SAF) and temporary directories (direct files).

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
