# Limits when reading and importing text

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Rules](#rules)
- [Opening a note](#opening-a-note)
- [Search and index warm-up](#search-and-index-warm-up)
- [Importing a file](#importing-a-file)
- [Messages](#messages)
- [Limitations](#limitations)
<!-- /toc -->

The app reads text only when it is small enough to hold in memory and valid UTF-8. A file that breaks either rule is refused before it is processed, so it cannot exhaust memory or be saved back with damaged characters.

## Rules

| Rule | Value | Where |
|---|---|---|
| Largest note the app reads | 5 MB (`MAX_NOTE_READ_BYTES`) | `StorageConstants.kt` |
| Largest file the app imports | 5 MB (`MAX_IMPORT_BYTES`) | `src/shared/constants/import-limits.js` |
| Encoding | strict UTF-8; a byte sequence that is not valid UTF-8 is an error, never replaced | `readStrictText` (Kotlin), `readBoundedText` (JavaScript) |

The size is checked first, from the file length, so a file over the limit is refused without reading any of its content.

## Opening a note

`readAll` in `StorageAccess.kt` is the single place that reads note text. Opening a note, searching and warming the index all go through it.

When a note cannot be read, `readAll` returns nothing for it. The note screen then asks `noteReadProblem` why, and shows one message per cause. The note is not opened, so the editor never holds a body that could be saved over the original file.

| Cause | Code |
|---|---|
| Larger than the limit | `too_large` |
| Not valid UTF-8 | `not_utf8` |
| Any other read failure | `unreadable` |

Paths that load a body without opening the note in the editor (mentions, sharing, export, daily note, block ids) treat an unreadable note as empty and show no message.

## Search and index warm-up

A note that is too large or not UTF-8 is skipped while reading its text. It is not an error and does not stop the other notes. Its title and name stay in the index; its text is not searched.

## Importing a file

Importing reads the picked file in bounded chunks: at most the limit plus one byte, so a larger file is detected without loading it. A file that is not valid UTF-8 is refused. Only `content` URIs are accepted; `file` URIs are ignored.

## Messages

| Cause | English |
|---|---|
| Note too large | This note is too large to open |
| Note not UTF-8 | This note isn't UTF-8 text, so it can't be opened safely |
| Note unreadable | Couldn't open this note |
| Import too large | The file is too large to import (maximum 5 MB) |
| Import not UTF-8 | The file isn't UTF-8 text, so it can't be imported |
| Import failed | Couldn't import the file |

They are translated in every file of `src/translations`.

## Limitations

- A valid note over 5 MB cannot be opened or edited in the app. There is no read-only mode and no reading by parts.
- A note in another encoding (Latin-1, UTF-16) cannot be opened. There is no way to open it anyway or convert it.
- Search does not find text inside skipped notes, and nothing tells the user they were skipped.
- Import has the same size limit and the same encoding rule, and neither can be forced. The picker accepts any file type; the refusal comes after the file is chosen.
- Flows that read a body without opening the note treat an unreadable one as empty, silently.
- A note that changes outside the app while open and then becomes too large or invalid is not handled.
- Translations other than English have no review by a native speaker.

## Large notes in read mode

A note of 512 K characters or more, opened in read mode, uses a virtual reader. The engine splits the text into blocks at blank lines (never inside code fences, comments, raw HTML or math; a block that grows past the size limit is cut at the next line, except inside a table, which stays whole), the app sends only that index to the editor view, and the view renders the few windows near the screen from the editor document. Definitions of links and footnotes that a window uses are added to it before rendering.

Footnotes are numbered across the whole note, in order of first reference, and drawn in one section after the last window. Each reference and each backlink uses the same number and id it would have in the whole note.

A jump to a heading, from the outline or from a link with a heading name, scrolls to the window that holds it and centers the heading once the window is drawn.

Known limits:

- A jump to a block anchor uses the plain reader.
- Inline footnotes (`^[text]`) are not numbered across windows.
- A link from a footnote reference to its entry, or back, draws the window that holds the target and scrolls to it.
- The browser engine of the phone computes `scrollIntoView` with single-precision numbers, so it stops near 5.59 million px; the reader scrolls by setting the scroll offset instead, which reaches the end of a 4.9 MB note.
- The page layout of that engine is capped at 11,184,810 px: in a note taller than that (about 450,000 short lines), the headings and entries past the cap cannot be reached.
- A heading with formatting is found by its position in the window, not by its text.
- The editor is created the first time the note leaves read mode.

