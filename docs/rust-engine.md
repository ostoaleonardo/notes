# Rust engine API

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Modules](#modules)
- [Common parameters](#common-parameters)
- [Engine](#engine)
  - [`Engine::new(database_path, locale_tag)`](#enginenewdatabase_path-locale_tag)
  - [`plan`](#planfolder_path-scanned)
  - [`write`](#writefolder_path-inputs)
  - [`remove`](#removefolder_path-filenames)
  - [`indexed_notes`](#indexed_notes)
  - [`query`](#querystatement-params)
  - [`list_notes`](#list_notesfolder_paths)
  - [`backlink_candidates`](#backlink_candidatesnames-markdown_target)
  - [`backlinks`](#backlinkstarget_path-overlay-reader)
  - [`resolve_links`](#resolve_linksoverlay-self_path-texts)
  - [`mentions`](#mentionstarget_path-overlay-reader)
  - [`mention_candidates`](#mention_candidatesterms)
  - [`delete_folder`](#delete_folderfolder_path)
  - [`rename_folder_index`](#rename_folder_indexfolder_path-new_name)
  - [`mark_stale`](#mark_stalefolder_path-limit)
- [Indexing: `sync`](#indexing-sync)
  - [`Engine::sync(folder_path, source, progress)`](#enginesyncfolder_path-source-progress)
- [Saving: `save`](#saving-save)
  - [`save_note`](#save_notefolder_path-sink-filename-text-expected_modified)
  - [`save_notes`](#save_notesfolder_path-sink-requests)
  - [`rename_note`](#rename_notefolder_path-sink-from-to-text-history)
  - [`delete_note`](#delete_notefolder_path-sink-filename)
- [Repository operations: `ops`](#repository-operations-ops)
  - [`rename_folder`](#rename_folderrepository-path-new_name)
  - [`remove_folder`](#remove_folderrepository-path-drop_versions)
  - [`trash_note`](#trash_noterepository-folder_path-filename-trash_path)
  - [`move_note`](#move_noterepository-request-to_sink)
- [File names: `names`](#file-names-names)
  - [`sanitize_filename`](#sanitize_filenametitle-extension)
  - [`unique_name`](#unique_nameexisting-stem-extension-current)
  - [`title_taken`](#title_takenexisting-title-current)
  - [`name_key` and `names_collide(a, b)`](#name_keyname-and-names_collidea-b)
  - [`has_link_breaking_chars`](#has_link_breaking_charstitle)
- [Merging edits: `merge`](#merging-edits-merge)
- [Files by path: `repository`](#files-by-path-repository)
- [Source and sink: `source`](#source-and-sink-source)
- [Parsing: `syntax`](#parsing-syntax)
  - [`parse_note`](#parse_notetext)
  - [`compose` and `decompose(content)`](#composefields-body-and-decomposecontent)
  - [`inline_tags`, `wiki_links(text)`, `normalize(text)`](#inline_tagstext-wiki_linkstext-normalizetext)
- [Links: `links`](#links-links)
- [History: `versions`](#history-versions)
- [Search: `search`](#search-search)
  - [`parse_query`](#parse_querysource)
  - [`Highlighter`](#highlighterneworquery-match_case-and-highlightersnippetscontent-limit)
  - [`Query::compile(node)` and `Query::matches(note, match_case)`](#querycompilenode-and-querymatchesnote-match_case)
  - [`requirement_of`](#requirement_ofquery-folders)
  - [`Engine::search(request, source)`](#enginesearchrequest-source)
  - [`SearchSession::step(size)`](#searchsessionstepsize)
  - [`Engine::warm(folder_paths, source)`](#enginewarmfolder_paths-source)
- [Others](#others)
<!-- /toc -->

Reference for developers: the functions of the Rust engine (`crates/core`) with what each parameter means, and short examples. The app's JavaScript does not call these directly; it uses the [Kotlin module API](kotlin-module-api.md), which forwards to them through the [Kotlin layer](kotlin-layer.md). For a plain-language tour start with the [Overview](architecture.md).

## Modules

`crates/core` is split by responsibility. The sections below document each one.

| Module | Goal |
|---|---|
| `engine`, `pool` | The entry point and the database connections |
| `index` | The SQLite index: schema, writer, reader, folders, listing |
| `sync`, `reconcile` | Find what changed on disk and update the index |
| `source` | Read notes and write them atomically |
| `save` | Save, rename and delete a note with conflict detection |
| `lifecycle` | Create and update a note: pick its name, merge outside edits, save or rename |
| `ops` | Folder and move operations that keep files, index and history consistent |
| `syntax` | Understand note text: frontmatter, tags, links, compose and decompose |
| `links` | Resolve wiki links, find backlinks, rewrite links on rename |
| `search` | Query evaluation, prefilter, steps and a text cache |
| `versions` | Note history stored as line differences |
| `names` | Safe, unique file names |
| `repository` | Small files and folders by path (history, state) |
| `state` | The `.notes/` state files |
| `collation` | Sort titles by the device language |
| `error` | Stable error codes |

## Common parameters

| Parameter | Meaning | Example |
|---|---|---|
| `folder_path` | Folder inside the repository, `/` separated. Empty string is the root. | `""`, `"Work/2026"` |
| `filename` | Note file name inside that folder, with `.md`. | `"Plan.md"` |
| `note path` | `folder_path` and `filename` joined with `/`. The note's name. | `"Work/2026/Plan.md"` |
| `expected_modified` | `Option<i64>`: the modified time (ms) the caller last saw. `None` means "create, the file must not exist". | `Some(1733500000000)` |
| `sink`, `source` | The file access the caller provides ([platform traits](architecture.md#why-a-separate-engine-layer)). | `&FsSink::new(root)` |

All functions return `Result<_, Error>`. `Error` is `Busy` (retryable), `Database`, `Collation`, `Io`, `AlreadyExists`, `InvalidName`, `InvalidQuery`; `code()` gives a stable `ErrorCode` and `report()` a serializable `{ code, message }`.

## Engine

The entry point. Owns the database connections and the sort keys.

### `Engine::new(database_path, locale_tag)`

- `database_path`: file of the index, one per repository.
- `locale_tag`: language used to sort titles, such as `"es"` or `"en-US"`. Fails with `Collation` if the locale has no data.

```rust
let engine = Engine::new("repository-index-9f1c.db", "es")?;
```

### `plan(folder_path, scanned)`

Compares a scan with the indexed rows of the folder. `scanned` is a list of `ScannedFile { filename, modified, size }`. Returns a `ReconcilePlan`: which files are added, updated, removed or unchanged.

### `write(folder_path, inputs)`

Parses notes in parallel and writes them (with their tags, links, properties and full-text row) in one transaction. `inputs` is a list of `NoteInput { filename, text, modified, size }`. Returns `BatchStats`.

### `remove(folder_path, filenames)`

Deletes the index rows of files that no longer exist.

### `indexed_notes()`

Every indexed note as parallel arrays `folder_paths`, `filenames`, `modified`. Tells the app which notes the index already covers.

### `query(statement, params)`

Runs a read-only SQL statement. `statement` uses `?` placeholders, `params` fills them in order. Returns column names and rows.

```rust
let result = engine.query("SELECT title FROM notes WHERE size > ?", &[Value::Integer(1000)])?;
```

### `list_notes(folder_paths)`

The metadata of every note in those folders as one JSON array (`folderPath`, `filename`, `title`, `createdAt`, `updatedAt`, `tags`, `inlineTags`, `properties`, `linkTexts`, `invalidFrontmatter`, `rawFrontmatter`). Written straight to a string for speed.

### `backlink_candidates(names, markdown_target)`

Notes whose indexed links point at any of `names` (normalized titles and aliases of the target) or at `markdown_target`. Candidates only: `backlinks` verifies them.

### `backlinks(target_path, overlay, reader)`

Paths of the notes that link to `target_path`. Loads every indexed note (path, title, aliases) and applies `overlay` on top: the notes the index does not reflect yet, and the target when its title differs. Then it selects candidates with `backlink_candidates` plus the overlay notes, reads their bodies (without frontmatter) through `reader`, and confirms them with `find_backlinks`. `RootReader` is the filesystem reader for a repository root.

### `resolve_links(overlay, self_path, texts)`

Resolves wiki link texts with `NoteIndex::resolve` over the indexed notes plus `overlay`: for each text, the path of the note it points at (or `None`), the link target and the anchor. `self_path` is the note a bare `#Heading` refers to.

The indexed notes and their name maps are kept in memory (`LinkCatalog`) and reused by every link operation until a write to the index changes its change counter. A non-empty `overlay` builds a temporary catalog on a copy.

### `mentions(target_path, overlay, reader)`

Paths of the notes that mention the title or an alias of `target_path` in plain text. Same inputs and candidate selection as `backlinks` (the trigram `mention_candidates`, or every note when a name is too short), then keeps the notes that do not already link to the target and whose body, outside links, code and tags, contains a name on word boundaries. `link_mentions(text, note)` rewrites those mentions as wiki links.

### `mention_candidates(terms)`

Notes that may contain any of `terms`, using the trigram index. Returns `None` when a term has fewer than 3 characters, meaning "scan the notes instead".

### `delete_folder(folder_path)`

Removes a folder, its subfolders and their notes from the index.

### `rename_folder_index(folder_path, new_name)`

Renames a folder in the index with one `UPDATE`. `new_name` is the new last segment only.

### `mark_stale(folder_path, limit)`

Development helper: resets the modified time of up to `limit` notes so the next sync re-reads them. Returns how many.

## Indexing: `sync`

### `Engine::sync(folder_path, source, progress)`

Scans, finds the changes, removes vanished notes, then reads, parses and writes the changed ones.

- `source`: a `NoteSource` that lists and reads the notes of the folder.
- `progress`: `Fn(done, total)` called as batches finish.

Returns `SyncStats { total, added, updated, removed, unchanged, unreadable, scan_ms, read_parse_ms, write_ms }`. A note that cannot be read counts as `unreadable` and stays out of the index.

```rust
let source = FsSource::new(root);
let stats = engine.sync("", &source, &|done, total| println!("{done}/{total}"))?;
```

## Saving: `save`

All of these also update the index row, so the next sync sees the note as unchanged. Result: `SaveOutcome` is `Saved(stamp)`, `Conflict { disk_modified }`, `Missing` or `Failed(message)`.

### `save_note(folder_path, sink, filename, text, expected_modified)`

Writes one note. `text` is the whole file. A different modified time on disk gives `Conflict`; `expected_modified = None` and an existing file also gives `Conflict`.

```rust
match engine.save_note("Work", &sink, "Plan.md", "# Plan", Some(last_seen))? {
    SaveOutcome::Saved(stamp) => last_seen = stamp.modified,
    SaveOutcome::Conflict { disk_modified } => ask_user(disk_modified),
    _ => {}
}
```

### `save_notes(folder_path, sink, requests)`

The same for a batch. `requests` is `SaveRequest { filename, text, expected_modified }` per note. Returns one outcome per request, indexed in one transaction.

### `rename_note(folder_path, sink, from, to, text, history)`

Writes `to` with `text`, moves the history, deletes `from` and swaps the index rows. `from` and `to` are filenames. `history` is an optional `HistoryMove { versions, from_path, to_path }` (note paths): the history of `from_path` replaces whatever is stored under `to_path`, so a note never inherits a stale history. If the history cannot be moved, the new file is removed and the original stays. `Conflict` if `to` already exists.

### `delete_note(folder_path, sink, filename)`

Deletes the file and its index row. A missing file is not an error.

## Repository operations: `ops`

Each takes a `Repository { ops, versions }` (the file operations and the history store) and keeps files, index and history consistent in one call.

### `rename_folder(repository, path, new_name)`

Renames a directory, renames its row in the index and the history under the old prefix. `path` is the current folder path, `new_name` only the new last segment. Restores the directory name if a later step fails. Returns the new path.

```rust
let new_path = engine.rename_folder(&repository, "Work", "Projects")?; // "Projects"
```

### `remove_folder(repository, path, drop_versions)`

Removes the index rows, the directory and its contents. With `drop_versions` also the history of its notes.

### `trash_note(repository, folder_path, filename, trash_path)`

Moves the note into `trash_path` (a folder path such as `".trash"`) under a free name (`Plan (2).md`), keeping its modified time, and drops its index row. Its history stays under the original key. Returns the final name.

### `move_note(repository, request, to_sink)`

`request` is `MoveRequest { filename, from_path, to_path }` (folder paths). `to_sink` writes in the destination folder. Moves the file (never overwriting and refusing a name that collides in case or normalization), renames its history (undoing the move if that fails) and refreshes both index folders. Returns `Moved(stamp)`, `TargetExists` or `SourceMissing`.

```rust
let request = MoveRequest { filename: "Plan.md", from_path: "Work", to_path: "Archive" };
let outcome = engine.move_note(&repository, &request, &archive_sink)?;
```

Not covered: deleting a repository root. On Android its tree root cannot be removed like a subdirectory, so JS handles that case.

## Note lifecycle: `lifecycle`

Three operations that compose the primitives above so every platform shares one flow. The UI stays two-phase: plan first (to update the screen at once), then persist.

### `plan_note_update(repository, sink, request)`

`request` is `PlanRequest { folder_path, previous_filename, previous_title, title }`. If the title did not change and the file exists, the note keeps its name. Otherwise it lists the folder's `.md` files: a title owned by another note returns `DuplicateTitle`, else the name becomes `unique_name(...)`. Returns `Planned(UpdatePlan { filename, path, renamed, modified })` (`path` is the folder plus the filename); `modified` is `None` when the file is gone.

### `create_note(repository, sink, folder_path, title, note)`

Picks a free file name for `title`, composes `note` (`NoteParts`) and saves it. Returns `CreateOutcome { filename, path, saved }`.

### `update_note(repository, sink, request)`

`request` is `UpdateRequest` with the plan, the `draft`, the `original` (the text the user opened) and `has_base`. When the file changed on disk since `known_modified`, it reads it and: keeps the disk text as a history version if there is no base, takes the disk text if the draft is untouched, or merges (`merge_note`) and keeps the disk text as a version when part of it was lost. Then it composes the file (reusing the previous raw frontmatter) and saves it, or renames it with its history when the plan says so. Returns `UpdateOutcome { saved, merged, kept_version_failed }`.

```rust
let PlanOutcome::Planned(plan) = engine.plan_note_update(&ops, &sink, &request)? else { return };
let outcome = engine.update_note(&repository, &sink, &update_request)?;
```

## File names: `names`

### `sanitize_filename(title, extension)`

A safe name from a title: characters that are not allowed (`/ \ : * ? " < > |` and control characters) become spaces, the text is NFC normalized, ends are trimmed, names reserved on Windows (`CON`, `PRN`, `AUX`, `NUL`, `COM1-9`, `LPT1-9`) get a `_`, and the result is cut to 255 bytes minus `extension` and 8 bytes kept for a ` (n)` suffix. Empty becomes `Untitled`. The extension is not appended; it only reserves room.

```rust
sanitize_filename("Plan/2026", ".md") // "Plan 2026"
```

### `unique_name(existing, stem, extension, current)`

First free `stem.ext`, `stem (2).ext`, `stem (3).ext`… `existing` are the names in the folder, `current` the note being renamed (it may keep or re-case its own name). Comparison uses `name_key`.

```rust
unique_name(&["Plan.md".into()], "Plan", ".md", None) // "Plan (2).md"
```

### `title_taken(existing, title, current)`

True when saving a note with this title would need a copy suffix, because another note in the folder already has that file name. `current` is the note being renamed, which never clashes with itself.

```rust
title_taken(&["Plan.md".into()], "plan", None) // true
```

### `name_key(name)` and `names_collide(a, b)`

`name_key` is NFC plus lower-case. `names_collide` is true when two names differ only in case or normalization, so a repository stays valid on macOS and Windows.

### `has_link_breaking_chars(title)`

True when a title contains `#`, `^`, `[` or `]`, which break wiki links.

Existing files are never renamed; the rules apply to new names and comparisons.

## Merging edits: `merge`

When a note changed on disk while it was open, the app combines both sides with a three-way merge. `base` is the text the app last knew, `mine` the draft, `theirs` the file on disk.

- **`merge_text(base, mine, theirs)`** returns `{ text, lost }`. If only one side changed, that side wins. Otherwise changes are merged by line: edits in different places are combined, the same edit on both sides counts once. If both sides changed the same lines, the draft is kept and `lost` is true so the disk text can be saved in the history.
- **`merge_note(base, mine, theirs)`** merges whole notes (`NoteParts`: body, tags, properties JSON, raw and invalid frontmatter). The body goes through `merge_text`; every other field comes from the draft if it changed it, else from disk.

```rust
merge_text("a\nb\nc", "A\nb\nc", "a\nb\nC") // { text: "A\nb\nC", lost: false }
```

## Files by path: `repository`

- **`RepositoryFiles`**: `read_text(path)`, `write_text(path, text)`, `delete_file(path)`, `list_files(path)`. Paths are repository-relative.
- **`RepositoryOps`**: `list_dir(path)` (names and whether each is a directory, sorted), `exists`, `create_dir` (recursive), `rename_dir` (fails with `AlreadyExists` instead of overwriting), `move_file` (`Moved`, `TargetExists`, `SourceMissing`), `remove_dir` (recursive; a missing directory is fine).
- **`FsRepository::new(root)`**: implementation over `std::fs`.
- **`validate_name(name)`**: rejects empty names, `.`, `..` and names with `/`, `\` or NUL (`InvalidName`). Used before every rename.

## Source and sink: `source`

- **`NoteReader::read(files)`**: text of each `NoteFile { folder_path, filename, modified, size }`, `None` when unreadable. All that search and the warm-up need.
- **`NoteSource::scan()`**: list the notes of a folder. Indexing uses it.
- **`FsSource::new(root)`**: scans (parallel stat) and reads over `std::fs`. Ignores hidden files and anything not ending in `.md`. Invalid UTF-8 is replaced, not rejected.
- **`NoteSink`**: `stat(filename)`, `write(filename, text)`, `delete(filename)`.
- **`FsSink::new(root)`**: writes a hidden temporary file, renames it over the target, verifies the size and retries up to 3 times.
- **`percent::{encode, decode}`**: percent encoding compatible with Android `Uri.encode`, also used for version file names.

## Parsing: `syntax`

### `parse_note(text)`

Splits front matter and body and extracts tags (front matter and inline), wiki links, markdown links, properties and the text to index. Code is ignored for tags and links. Invalid YAML is flagged, never fatal.

### `compose(fields, body)` and `decompose(content)`

`fields` is `NoteFields { tags, properties, invalid_frontmatter, raw_frontmatter }`. `compose` builds the file text; it reuses `raw_frontmatter` byte for byte while tags and properties did not change and only emits YAML when they did (matches js-yaml for the fixture; long strings are not folded). `decompose` is the reverse: body, tags, properties, raw front matter, or the raw text flagged invalid.

```rust
let parts = decompose("---\ntags: [todo]\n---\n# Plan");
// parts.body == "# Plan", parts.tags == ["todo"]
```

### `inline_tags(text)`, `wiki_links(text)`, `normalize(text)`

The inline tags and wiki link texts of a note; and the name normalization (NFC, trim, lower-case).

## Links: `links`

`NoteIndex` is built from `LinkNote { path, title, aliases }` for every note. `folders` is a map from note path to folder path, used to tell apart notes that share a title.

| Function | Parameters | Returns |
|---|---|---|
| `wiki_targets(body)` | note text | targets of the `[[…]]` links: alias after `\|` dropped, `#anchor` kept |
| `NoteIndex::find(link_text, folders)` | text inside `[[…]]`; folder map | the matching note: by title, then alias; with duplicates, the path in the link (`folder/title`) picks one |
| `NoteIndex::locate(link_text, folders)` | same | `find`, falling back to the part before `#` |
| `NoteIndex::resolve(link_text, folders, self_path)` | plus the current note's path | `locate` plus the anchor; a link starting with `#` points to the current note |
| `find_backlinks(target_path, index, folders, candidates)` | note to look for; index; folder map; candidate `{ path, body }` | paths whose links resolve to the target, markdown links included |
| `rename_links(content, target_path, new_title, index, folders, resolve_folders)` | text to rewrite; renamed note; its new title; index; folder maps | the text with every link rewritten, qualified with the folder when the new title would be ambiguous, keeping aliases and anchors |

```rust
let index = NoteIndex::new(&notes);
let linking = find_backlinks("Work/Plan.md", &index, &folders, &candidates);
```

## History: `versions`

Each note has one JSON file in `.notes/`, named with its percent-encoded note path. It stores the latest full text (`head`) and a list of entries; older entries keep a line delta against the next one, so history costs the size of the changes.

| Function | Parameters | What it does |
|---|---|---|
| `build_line_delta(from, to)` | two texts | line diff as `Hunk { at, remove, insert }`; one big hunk when the diff would exceed 4 000 000 cells |
| `apply_line_delta(text, delta)` | text; hunks | applies it: `apply(from, build(from, to)) == to` |
| `commit_version(raw, version)` | current file content or `None`; `NewVersion { id, title, created_at, content, max_versions, max_age_ms }` | adds a version unless head and title did not change, converts the old array format, keeps at most `max_versions` and, when `max_age_ms` > 0, none older (only the oldest are dropped; the newest is always kept) |
| `RepositoryVersions::new(repository)` | a `RepositoryFiles` | the store, serialized by a lock |
| `read(note_path)`, `write(note_path, json)`, `delete(note_path)`, `commit(note_path, version)` | note path | a corrupt file is moved aside with `.corrupt` and treated as missing |
| `rename(old, new)` | note paths | moves one note's history (empty stores are not moved) |
| `replace(old, new)` | note paths | like `rename`, but the target is always overwritten; used by `rename_note` |
| `rename_under(old_prefix, new_prefix)`, `delete_under(prefix)` | folder paths | the same for every note of a folder |
| `migrate_legacy(folder, folder_path)` | old folder; its path | moves old per-folder files into the repository-level `.notes/` |

## Search: `search`

The core parses the query text and evaluates the resulting tree. The interface needs the positions of every node for chips and highlights, so parsing and evaluating use two shapes of the same tree.

### `parse_query(source)`

Parses the text a user types into a JSON tree. Every node has `type`, `start`, `end` (UTF-16 positions, as JavaScript strings are indexed) and `raw`, plus its own fields: `value` and `phrase` (text), `pattern` (regex), `name` and `argument` (filter), `key` and `expression` (property), `operator` and `value` (compare), `child` (not) and `children` (and, or). The root is always an `and`. Malformed input never fails: an unclosed quote or group ends at the end of the text, an unknown operator or invalid regex becomes plain text. A regex is valid when the evaluator can compile it. The recorded queries in `tests/fixtures/search_parser.json` (generated from the previous JavaScript parser) pin this behavior.

### `Highlighter::new(query, match_case)` and `Highlighter::snippets(content, limit)`

Builds what the result list shows for a note: the first `limit` lines that contain a match, each as a `Snippet { text, ranges }`. `Highlighter` parses the query and keeps the text, phrase and regex terms that can be highlighted: terms under `content:`, `match-case:`, `ignore-case:`, `line:`, `block:`, `section:` and `task` operators, and not the ones under `-`, `tag:`, `file:`, `path:`, `has:`, `is:` or `[property]`. Case follows the nearest `match-case:` or `ignore-case:` operator, then `match_case`. Overlapping matches merge. A line longer than 140 units is cut around its first match with `…` marks and only the matches inside the cut are kept. `ranges` are UTF-16 units of `text`, as JavaScript slices strings. Regexes use the same engine as `matches`, so the highlight is what matched. `tests/fixtures/search_snippets.json` pins the output (generated from the previous JavaScript implementation).

### `Query::compile(node)` and `Query::matches(note, match_case)`

`compile` turns the tree into a query. User regexes use the fast `regex` engine (with `\w`, `\d`, `\b` and `.` translated to JavaScript semantics) when it accepts the pattern, otherwise `regress` (ECMAScript semantics, so look-around and back-references work). A pattern neither accepts is `InvalidQuery`.

`matches` checks a `NoteView { title, filename, folder, content, tags, properties, pinned }` against it, with `match_case` for case-sensitive text. Supported: plain text, phrases, regex, `file:`, `path:`, `content:`, `tag:` (with children), `line:`, `block:`, `section:`, `task:`, `task-todo:`, `task-done:`, `has:images`, `has:files`, `is:pinned`, `match-case:`, `ignore-case:`, `[property]` and `[property:value]` with comparisons and `null`.

### `requirement_of(query, folders)`

The prefilter: what every matching note must contain, as a tree of trigram terms (`Fts`), tags (`Tag`), `And` and `Or`. Only stable terms count (3 characters or more, no `.` or `/`, same length in lower case, already NFC); a term that could match a folder name is skipped for `path:`. `None` means the query cannot be narrowed (regex, properties, negations).

### `Engine::search(request, source)`

Opens a `SearchSession`. `source` is a `NoteReader` for the files. `request` (one camelCase JSON) has:

| Field | Meaning |
|---|---|
| `query` | the parsed tree |
| `sort` | one of six sort orders |
| `folderPaths` | folders to search (also used by `path:`) |
| `pinned` | pinned note paths, for `is:pinned` |
| `matchCase` | case-sensitive text |
| `unindexed` | notes the app lists but the index does not cover yet, with title, modified time, tags and properties. They replace an indexed note of the same path and take their place in the order (negative synthetic note ids) |

Fails with `InvalidQuery` when the query cannot be evaluated.

### `SearchSession::step(size)`

Takes the next `size` candidates, reads the files that are not cached in one call, evaluates them in parallel and returns the matches (`folder_path`, `filename`) in order, with `done`, `scanned` and `total`. `cancel()` makes the following steps return `done` without reading.

```rust
let session = engine.search(request, source)?;
loop {
    let step = session.step(200)?;
    show(&step.matches);
    if step.done { break; }
}
```

### `Engine::warm(folder_paths, source)`

Returns a `Warmup` that reads every note of the folders into the body cache in steps: `step(size)` returns `true` when done, `cancel()` stops it. The app runs it after each sync so the first search does not read files. The cache keeps the searchable text of each note by path, checked against `modified` and `size`, capped at 64 MB and evicting the least recently used.

The evaluator keeps the semantics of the old JS one on purpose: numbers parse like `Number()`, strings compare by UTF-16 units, property values convert like `String()`. `tests/search.rs` checks it against `tests/fixtures/search.json`, the reference produced by the JS evaluator before it was removed: when a rule changes on purpose, edit the fixture together with the Rust code. `tests/search_prefilter.rs` checks that the prefilter never drops a note the evaluator selects.

## Others

| Item | What it does |
|---|---|
| `collation::SortKeys::new(locale)` and `key(text)` | ICU4X collation key for a title as upper-case hex. Needs the locale data (about 1.3 MB for the full set). |
| `reconcile::plan(existing, scanned)` | The pure diff behind `Engine::plan`. |

The adapter that exposes all of this to Kotlin is described in the [Kotlin layer](kotlin-layer.md#uniffi-adapter).

## Read document

`syntax::ReadDocument` keeps the text of a note being read and its block index. `columns()` gives only what a reader needs to lay the note out: the blocks, with UTF-16 offsets, and the number of footnotes. `window(position)` gives one block followed by only the reference and footnote definitions it refers to, plus the footnotes it uses and how often each was referenced before it (the position after the last block is the footnote footer). `footnote_block` and `heading` answer where a jump lands, so footnote labels and heading texts never leave the core.

<!-- nav -->
---

← [Kotlin layer](kotlin-layer.md) · [Documentation](README.md)
<!-- /nav -->
