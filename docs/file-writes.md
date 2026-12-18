# How files are written

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Two ways of writing](#two-ways-of-writing)
- [Behavior by file type](#behavior-by-file-type)
- [Saving over an existing note](#saving-over-an-existing-note)
- [Starting the app after an interruption](#starting-the-app-after-an-interruption)
- [Damaged state files](#damaged-state-files)
- [Not covered](#not-covered)
<!-- /toc -->

Every write goes through the engine, except attachments, which Kotlin copies. The engine has two ways of writing a file, chosen by what the file is.

## Two ways of writing

| Way | Steps | If the app dies in the middle |
|---|---|---|
| Replace | Write a hidden temporary file next to the target (`.name.tmp`), `fsync` it, rename it over the target. | The target keeps the old content or has the new one. Only the temporary can be left behind. |
| Overwrite in place | Write over the same file, cut it to the new length, `fsync`. | The file can be half written. A backup made first covers this (see below). |

Overwriting in place keeps the same file, so the creation date of a note survives. A rename creates a new file with a new creation date.

## Behavior by file type

| File | Where | Written how | Protection | If it fails |
|---|---|---|---|---|
| Existing note | the note's folder | In place, with a backup first | Backup in `.notes/recovery`, size check, up to 3 attempts | The next start finishes the save |
| New note | the note's folder | Replace | Atomic | Nothing is left but a hidden temporary |
| Template | `templates/` | Same as a note (existing or new) | Same as a note | Same as a note |
| Welcome note and default templates | the repository | Same as a new note | Atomic | Same as a new note |
| State: `pinned.json`, `recents.json`, `drawer.json`, `searches.json`, `repository.json`, `appearance.json`, `daily-notes.json`, `file-recovery.json` | `.notes/` | Replace, one lock per repository | Atomic, invalid JSON is refused | The old file stays |
| Version history: `<note>.versions.json` | `.notes/` | Replace, one lock per repository | Atomic | The old file stays |
| Damaged copy: `*.corrupt` | `.notes/` | Replace, only if the text is different | Atomic | Nothing is lost, the original is untouched |
| Backup of a pending save | `.notes/recovery/<folder>/` | Replace | Atomic | The temporary is removed on the next start |
| Rename of a note or folder | the repository | Rename of the file or folder | Atomic on the same storage | The old name stays |
| Delete of a note | the repository | Remove the file and its pending backup | None needed | The note stays |
| New folder | the repository | Create, parents included | None needed | Nothing is created |
| Attachment (image, PDF, import) | the chosen folder | Kotlin copies the stream into the file | None: no temporary, no `fsync` | A partial file can be left, and a file with the same name is overwritten |
| Search index | app storage | SQLite with `journal_mode = WAL` and `synchronous = NORMAL` | SQLite's own journal | The index is rebuilt from the notes |

Where the file is written by the engine, the module is `atomic.rs` for both ways, `source/fs_sink.rs` for notes and `repository/fs_repository.rs` for state and history.

## Saving over an existing note

```mermaid
flowchart LR
    A["Write the new text<br/>to a backup<br/>(replace)"] --> B["Overwrite the note<br/>in place + fsync"] --> C["Delete the backup"]
    B --> D["Check the size,<br/>retry up to 3 times"]
```

If the note does not exist yet, it is written with replace and no backup is made. After every save the engine reads the size back. If it does not match the text, it writes again, up to 3 attempts, then returns an error. This catches short writes on shared storage.

## Starting the app after an interruption

When a repository is opened, the engine runs `recover_pending_writes` once:

| Found | Done |
|---|---|
| A hidden `*.tmp` directly inside `.notes/` | Deleted |
| A backup in `.notes/recovery` and the note is missing | The note is restored from the backup |
| A backup and the note differs | The note's current text is kept as a version, then the backup is written over the note |
| A backup identical to the note | The backup is deleted |
| A hidden temporary inside `.notes/recovery` | Deleted (that backup was never completed) |

Other hidden files in `.notes/` are left alone.

## Damaged state files

If a state or history file is not valid JSON when it is read:

1. The text is copied to `<file>.corrupt`, unless that copy already holds the same text.
2. The file is read as if it did not exist, so the app starts from the defaults.
3. The damaged file itself is not touched until the next change, which writes a new file from the defaults. Renaming a note or folder skips a damaged file without copying it.

The app never produces invalid JSON, because writes are atomic and the engine refuses invalid JSON. It can only come from an edit made outside the app.

## Not covered

- Power loss. The engine does not `fsync` the folder after a rename, so after a power cut the old file can come back. It is still a complete file.
- Attachments, as the table says.
- Other programs writing in the same repository: there is no lock between processes, so two writers on the same file can overwrite each other.
- Storage other than the phone's shared storage, such as an SD card formatted as FAT or exFAT, has not been tested.
