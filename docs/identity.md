# Names and storage

<!-- toc -->
[Documentation](README.md) · **Contents**

- [How things are named](#how-things-are-named)
- [Where things are stored](#where-things-are-stored)
- [The `.notes/` folder](#the-notes-folder)
- [Renaming and moving](#renaming-and-moving)
- [Starting clean](#starting-clean)
<!-- /toc -->

## How things are named

| Thing | What it is | Example |
|---|---|---|
| Repository | The folder you pick. It has a random id and the absolute path of its root (`rootPath`). Every folder and note inside is identified by its path. | `Documents/notes` |
| Folder | Any folder inside it. Named by its path. The repository root is `''` (empty). | `Work/2026` |
| Note | A markdown file. Named by its path from the repository root. | `Work/2026/Plan.md` |

The path *is* the name. There are no extra ids for notes or folders, so nothing needs to be kept in sync with the files.

```mermaid
flowchart TB
    R["Repository"] --> W["Work"]
    R --> I["Idea.md"]
    W --> Y["2026"]
    Y --> P["Plan.md"]
```

In this tree the notes are `Idea.md` and `Work/2026/Plan.md`, and the folders are `''` (root), `Work` and `Work/2026`.

Paths use `/`, have no leading slash and are normalized to NFC so accented letters compare equally. A note can move to another folder of the same repository, never to another repository.

## Where things are stored

```mermaid
flowchart LR
    A["Phone storage<br/>(app data)"]
    B["Your repository<br/>(notes + .notes)"]
    C["Index<br/>(disposable)"]
```

| Place | What is there | If it is lost |
|---|---|---|
| Phone storage (AsyncStorage) | The list of repositories (id, location, name), which one is active, a remembered list of its folders, language and a few global options. | Pick the repository again. |
| Your repository | The notes, and the hidden `.notes/` folder with per-repository settings and history. | Nothing: this is your data. |
| The index | A rebuildable copy of titles, tags and links. | The app rebuilds it. |

Because settings live inside the repository, copying or syncing the folder to another phone brings them along.

## The `.notes/` folder

Files inside it, each with a short example of what it holds. Every path they mention is relative to the repository.

**`repository.json`**: settings of this repository (where new notes go, attachment folder, link style, what happens on delete, editor options).

```json
{
  "newFileLocation": "root",
  "attachmentFolderPath": "files",
  "deleteBehavior": "repository-trash",
  "useMarkdownLinks": false,
  "tabSize": 4,
  "spellcheck": true
}
```

**`appearance.json`**: theme, accent color and heading font.

```json
{
  "theme": "dark",
  "accent": "red",
  "headingFont": "geist"
}
```

**`file-recovery.json`**: how often history is saved (minutes), how long it is kept (days, `0` = forever) and the most versions per note.

```json
{
  "interval": 5,
  "retention": 0,
  "maxVersions": 200
}
```

**`daily-notes.json`**: folder, date format and template of daily notes.

```json
{
  "folder": "Daily",
  "format": "YYYY-MM-DD",
  "template": "templates/daily.md"
}
```

**`pinned.json`**: pinned notes, in Obsidian's bookmark format.

```json
[
  {
    "type": "file",
    "path": "Work/2026/Plan.md",
    "ctime": 1733500000000
  }
]
```

**`recents.json`**: the open note and the recently opened ones.

```json
{
  "active": "Work/Plan.md",
  "recents": [
    "Work/Plan.md",
    "Idea.md"
  ]
}
```

**`drawer.json`**: sort order, view, collapsed folders and tag sort of the drawer.

```json
{
  "sort": "modified-desc",
  "view": "notes",
  "collapsed": ["Archive"],
  "tagSort": "name-asc"
}
```

**`searches.json`**: saved and recent searches and the search options.

```json
{
  "saved": [
    {
      "query": "tag:#todo",
      "matchCase": false
    }
  ],
  "recent": ["plan", "roadmap"],
  "sort": "name-asc",
  "matchCase": false,
  "moreContext": false
}
```

**`<note path>.versions.json`**: the history of one note, named with its percent-encoded path (`Work%2FPlan.md.versions.json`). `head` is the latest text; each entry stores the difference to the next version (`delta`, `null` for the first).

```json
{
  "head": "# Plan\n\nShip it",
  "entries": [
    {
      "id": "f1cf…",
      "title": "Plan",
      "createdAt": 1733500000000,
      "delta": null
    }
  ]
}
```

Details:

- `.notes/` is never indexed or listed as notes.
- Unknown fields are kept when a file is rewritten.
- A path that points to a deleted note is ignored when read.
- Each file has exactly one writer in the code, otherwise two writers overwrite each other.
- In code, settings are read with `useSetting(key)` / `useSettings()`; the other files use `useRepositoryStateFile`.

## Renaming and moving

Since the path is the name, renaming or moving changes every place that mentions it. One function does it all: `renamePaths(from, to)`.

Example: renaming the folder `Work` to `Projects`:

| Before | After |
|---|---|
| `Work/2026/Plan.md` (note) | `Projects/2026/Plan.md` |
| pinned `Work/2026/Plan.md` | pinned `Projects/2026/Plan.md` |
| recents, drawer, daily-notes folder `Work/...` | `Projects/...` |

In the index it is a single change: the folder's name. The notes inside keep their rows.

If the note you have open disappears (for instance its folder was deleted), the app goes back to the home screen.

## Starting clean

After a reinstall the app starts empty: pick the repository again and grant access. Your notes and `.notes/` settings are still there, so everything comes back.

<!-- nav -->
---

← [Overview](architecture.md) · [Documentation](README.md) · [Search index](index-schema.md) →
<!-- /nav -->
