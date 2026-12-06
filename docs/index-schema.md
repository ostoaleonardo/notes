# Search index

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Overview](#overview)
- [Keys and relationships](#keys-and-relationships)
- [One file per repository](#one-file-per-repository)
- [When it is rebuilt](#when-it-is-rebuilt)
- [Folders as a tree](#folders-as-a-tree)
- [Columns](#columns)
  - [`folders`](#folders)
  - [`notes`](#notes)
  - [`tags`](#tags)
  - [`links`](#links)
  - [`markdown_links`](#markdown_links)
  - [`properties`](#properties)
  - [`meta`](#meta)
  - [`note_fts`](#note_fts)
- [Technical details](#technical-details)
<!-- /toc -->

The index is a SQLite database the engine keeps for each repository. It is only a fast lookup table: your files are the source of truth, and the app can delete and rebuild the index whenever needed. It stores titles, tags, links and properties, never the note text itself.

## Overview

```mermaid
erDiagram
    folders ||--o{ folders : "contains"
    folders ||--o{ notes : "holds"
    notes ||--o{ tags : "has"
    notes ||--o{ links : "has"
    notes ||--o{ markdown_links : "has"
    notes ||--o{ properties : "has"
    notes ||--o| note_fts : "searchable"

    folders {
        int folder_id PK
        int parent_id FK
        text name
    }
    notes {
        int note_id PK
        int folder_id FK
        text filename
        text title
    }
    tags {
        int note_id PK, FK
        int position PK
        text name
    }
    links {
        int note_id PK, FK
        int position PK
        text text
    }
    markdown_links {
        int note_id PK, FK
        int position PK
        text target
    }
    properties {
        int note_id PK, FK
        int position PK
        text key
    }
    note_fts {
        int rowid
        text title
        text content
    }
    meta {
        text key PK
        text value
    }
```

Only the main columns are drawn. `PK` is a primary key and `FK` a foreign key (both explained below).

| Table | Holds | Example row |
|---|---|---|
| `folders` | One row per folder | `Work` inside the root |
| `notes` | One row per note | `Plan`, in folder `Work` |
| `tags` | Tags of a note | `todo` |
| `links` | `[[wiki links]]` in a note | `Roadmap` |
| `properties` | Frontmatter fields | `status: draft` |
| `markdown_links` | Links written as `[text](wikilink://…)` | `Work/Roadmap.md` |
| `note_fts` | The full-text search table | the words of a note |
| `meta` | Settings of the index itself | `collation_locale: en-US` |

## Keys and relationships

- **Primary key (PK)**: the column (or pair of columns) that identifies one row. No two rows share it.
- **Foreign key (FK)**: a column that holds the primary key of a row in another table. It links the two rows.
- **Unique**: a combination that cannot repeat, but does not identify rows by itself.
- **Cascade**: when a row is deleted, the rows that point to it are deleted too.

| Table | Primary key | Foreign key | Unique |
|---|---|---|---|
| `folders` | `folder_id` | `parent_id` → `folders.folder_id` | (`parent_id`, `name`) |
| `notes` | `note_id` | `folder_id` → `folders.folder_id` | (`folder_id`, `filename`) |
| `tags` | (`note_id`, `position`) | `note_id` → `notes.note_id` | |
| `links` | (`note_id`, `position`) | `note_id` → `notes.note_id` | |
| `markdown_links` | (`note_id`, `position`) | `note_id` → `notes.note_id` | |
| `properties` | (`note_id`, `position`) | `note_id` → `notes.note_id` | |
| `meta` | `key` | none | |
| `note_fts` | `rowid` (equals `notes.note_id`) | none (see below) | |

Relationships (`1:N` = one to many, `1:1` = one to one):

| From | To | Kind | Meaning |
|---|---|---|---|
| `folders` | `folders` | 1:N | A folder contains subfolders (`parent_id`). The root has no parent. |
| `folders` | `notes` | 1:N | A folder holds many notes; a note is in exactly one folder. |
| `notes` | `tags`, `links`, `markdown_links`, `properties` | 1:N | A note has any number of each. `position` numbers them 0, 1, 2… within the note, which with `note_id` forms the primary key. |
| `notes` | `note_fts` | 1:1 | Each note has one search row, joined by `rowid = note_id`. SQLite's search tables cannot declare a foreign key, so the engine removes the search row itself when a note is removed. |
| `meta` | none | none | Standalone settings. |

All foreign keys are `ON DELETE CASCADE`:

- Deleting a folder deletes its subfolders and notes.
- Deleting a note deletes its tags, links, markdown links and properties.

Example: deleting `Work` removes the `Work` row, then `Work/2026`, then every note inside, then all their tags and links. The engine deletes their `note_fts` rows first.

## One file per repository

Each repository has its own file, `repository-index-<repositoryId>.db`. Forgetting a repository deletes that file; repositories never see each other's data.

## When it is rebuilt

The file is dropped and recreated when:

- `SCHEMA_VERSION` (currently 1) in `crates/core/src/index/sql.rs` changes. Bump it whenever the stored format changes.
- The device language changes (the sort order of titles depends on it).

Otherwise it is updated incrementally: a note whose modified time and size are unchanged is skipped.

## Folders as a tree

Each folder row points to its parent, and the root has no parent. Paths are computed, not stored.

| `folder_id` | `parent_id` | `name` | Path |
|---|---|---|---|
| 1 | none | (empty) | `` (root) |
| 2 | 1 | `Work` | `Work` |
| 3 | 2 | `2026` | `Work/2026` |

Renaming `Work` to `Projects` changes one cell. Notes keep their `folder_id`, so nothing else is touched. Deleting a folder deletes its subfolders and notes automatically (`ON DELETE CASCADE`).

## Columns

Each table, column by column. `note_id` and `folder_id` are internal numbers the database assigns; they never leave the engine (the app always uses paths).

### `folders`

Key column: `PK` primary key, `FK` foreign key, `UK` part of a unique combination.

| Column | Key | What it is | Example |
|---|---|---|---|
| `folder_id` | PK | Internal number of the folder. | `2` |
| `parent_id` | FK | The `folder_id` of the folder that contains it. Empty for the root. | `1` |
| `name` | UK | The folder's own name, not its full path. Empty for the root. | `Work` |

`name` is unique inside its parent: two `Work` folders cannot share a parent.

### `notes`

| Column | Key | What it is | Example |
|---|---|---|---|
| `note_id` | PK | Internal number of the note. | `15` |
| `folder_id` | FK, UK | The folder the note is in. | `2` |
| `filename` | UK | File name with extension. Unique inside its folder. | `Plan.md` |
| `title` | | The name shown in lists: the filename without `.md`. | `Plan` |
| `sort_key` | | A code that makes titles sort the way people expect in the device language (accents and case handled). Sorting by this column is the list order. | `0F2A…` |
| `modified` | | When the file was last changed, in milliseconds. Together with `size` it tells the app whether the note changed. | `1733500000000` |
| `size` | | File size in bytes. | `2048` |
| `invalid_frontmatter` | | `1` when the front matter (the `---` block at the top) is broken and could not be read. | `0` |
| `frontmatter` | | The original front matter text, kept as written so saving does not reformat it. | `tags: [todo]` |

### `tags`

One row per tag of a note.

| Column | Key | What it is | Example |
|---|---|---|---|
| `note_id` | PK, FK | The note the tag belongs to. | `15` |
| `position` | PK | Order of the tag within the note (0, 1, 2…). | `0` |
| `name` | | The tag, without `#`. | `todo` |
| `inline` | | `1` if written in the text as `#todo`, `0` if listed in the front matter. | `1` |

### `links`

One row per `[[wiki link]]` in a note.

| Column | Key | What it is | Example |
|---|---|---|---|
| `note_id` | PK, FK | The note that contains the link. | `15` |
| `position` | PK | Order of the link within the note. | `0` |
| `text` | | The link exactly as written inside `[[ ]]`. | `Work/Roadmap#Goals` |
| `name` | | The title it points to, simplified (lower case, without folder) so notes can be found fast. | `roadmap` |
| `anchor_name` | | The full target when the link has a `#heading`, simplified. Empty otherwise. | `roadmap#goals` |

### `markdown_links`

Links written in markdown style, `[label](wikilink://…)`.

| Column | Key | What it is | Example |
|---|---|---|---|
| `note_id` | PK, FK | The note that contains the link. | `15` |
| `position` | PK | Order within the note. | `0` |
| `target` | | Where the link points. | `Work/Roadmap.md` |

### `properties`

The front matter fields of a note, except tags.

| Column | Key | What it is | Example |
|---|---|---|---|
| `note_id` | PK, FK | The note they belong to. | `15` |
| `position` | PK | Order within the front matter. | `0` |
| `key` | | The field name. | `status` |
| `value` | | The field value as JSON text, so numbers, true/false, lists and nested fields keep their type. | `"draft"` or `3` |

### `meta`

Settings of the index itself.

| Column | Key | What it is | Example |
|---|---|---|---|
| `key` | PK | Setting name. Today only `collation_locale`: the language used for `sort_key`. | `collation_locale` |
| `value` | | Its value. If it differs from the device language, the index is rebuilt. | `es` |

### `note_fts`

The full-text search table. It lets search find words inside notes quickly without reading the files.

| Column | What it is |
|---|---|
| `rowid` | Same number as the note's `note_id`, so each row belongs to one note. |
| `title` | The note title, searchable. |
| `content` | The note text, searchable. It is indexed but **not stored**: the index can find a word, but cannot give the text back. |

It cuts text into 3-letter pieces (trigram), so any fragment of 3 or more characters is found, and it ignores accents.

## Technical details

Connection: a small pool of up to 4 idle connections, `journal_mode = WAL`, `synchronous = NORMAL`, `foreign_keys = ON`. Writes use `BEGIN IMMEDIATE`; a locked database is the retryable `Busy` error.

- `folders`: `UNIQUE(parent_id, name)`. Paths come from a recursive query, cached in memory and cleared on every folder operation.
- `notes`: `UNIQUE(folder_id, filename)`; `sort_key` is the ICU collation key in upper-case hex.
- `links.name` is the normalized title after the last `/`; `links.anchor_name` the normalized target when there is a `#anchor`.
- `note_fts` is FTS5, contentless (`content=''`, `contentless_delete=1`), trigram tokenizer with `remove_diacritics 1`. Queries alias `rowid AS note_id`.
- Child tables (`tags`, `links`, `markdown_links`, `properties`) are `WITHOUT ROWID` with `PRIMARY KEY(note_id, position)` and cascade on delete.
- Indexes: `notes(sort_key, note_id)`, `notes(modified, sort_key, note_id)`, `tags(name COLLATE NOCASE)`, `links(text COLLATE NOCASE)`, `links(name)`, `links(anchor_name)`, `markdown_links(target)`.
- Names and mentions are normalized with NFC, trimming and lower-casing.

<!-- nav -->
---

← [Names and storage](identity.md) · [Documentation](README.md) · [Development](development.md) →
<!-- /nav -->
