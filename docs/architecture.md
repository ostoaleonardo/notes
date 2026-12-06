# Overview

<!-- toc -->
[Documentation](README.md) · **Contents**

- [The parts](#the-parts)
- [What happens when you...](#what-happens-when-you)
  - [Open a repository](#open-a-repository)
  - [Save a note](#save-a-note)
  - [Search](#search)
  - [Rename a note](#rename-a-note)
- [Why a separate engine layer](#why-a-separate-engine-layer)
<!-- /toc -->

Notes is a phone app. It reads and writes markdown files and keeps a small database next to them, only to be fast.

## The parts

```mermaid
flowchart TB
    A["App screens"] --> B["Android layer"]
    B --> C["Rust engine"]
    C --> D[("Search index")]
    B --> E[("Your files")]
```

| Part | Where | What it does |
|---|---|---|
| App screens | `src/`, `app/` | Everything you see: lists, editor, search box, settings. Written in JavaScript (React Native). |
| Android layer | `packages/repository-engine` | Talks to Android: opens your folder, reads and writes files, passes data to the engine. Written in Kotlin. |
| Rust engine | `crates/core` | The "brain": understands note text, keeps the index, saves safely, finds links and search results. It knows nothing about Android. |
| Search index | one file per repository | A database that remembers each note's title, tags and links so lists and search are instant. It can be deleted at any time; the app rebuilds it from your files. |

Each part has its own page: [JavaScript app](javascript-app.md), [Kotlin layer](kotlin-layer.md) and [Rust engine](rust-engine.md).

`crates/uniffi` is a thin translator between Kotlin and Rust. `crates/bindgen` generates it.

The app code is grouped by feature: `src/features/<feature>/` holds what only one feature uses, `src/shared/` what several share.

## What happens when you...

### Open a repository

```mermaid
flowchart LR
    A["Scan files"] --> B["Find changes"] --> C["Read changed notes"] --> D["Update index"]
```

Only new or edited notes are read. A note counts as changed when its modified time or size differs from what the index remembers. The first time can take a while on a big repository; after that it is almost instant.

### Save a note

```mermaid
flowchart LR
    A["Check file"] --> B["Write temp file"] --> C["Replace note"] --> D["Update index"]
```

- If the file changed on disk since you opened it (for example another app edited it), the engine reports a conflict instead of overwriting.
- Writing to a temporary file first means a crash never leaves a half-written note.

### Search

The app turns your query into a tree of conditions. The engine uses the index to pick likely notes (for example, notes with the tag `#todo`), then checks each one against the real text.

### Rename a note

Links in other notes that point to it are rewritten, so nothing breaks. Example: renaming `Plan` to `Roadmap` changes `[[Plan]]` to `[[Roadmap]]` in every note that linked to it.

## Why a separate engine layer

The engine only asks for four things: list notes, read notes, write notes, and handle small files and folders. Android implements them with its file system API (SAF), or with plain file access when the user grants all-files access. A future desktop version would only need the plain version.

| Need | Plain files | Android (SAF) |
|---|---|---|
| List and read notes | `FsSource` | `ProviderNoteSource` |
| Write and delete a note | `FsSink` | `ProviderNoteSink` |
| Small files and folders (history, settings) | `FsRepository` | `ProviderRepository` |

<!-- nav -->
---

[Documentation](README.md) · [Names and storage](identity.md) →
<!-- /nav -->
