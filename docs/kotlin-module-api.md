# Kotlin module API (`repository-engine`)

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Parameters used everywhere](#parameters-used-everywhere)
- [Indexing](#indexing)
  - [`indexRepository` · async](#indexrepositoryrepositoryid-rooturi-folderpath--async)
  - [`listIndexedNotes` · async](#listindexednotesrepositoryid--async)
  - [`listNoteMetadata` · async](#listnotemetadatarepositoryid-folderpaths--async)
  - [`queryIndex` · async](#queryindexrepositoryid-sql-params--async)
  - [`markNotesStale` · async](#marknotesstalerepositoryid-folderpath-limit--async)
  - [`deleteFolderIndex` · async](#deletefolderindexrepositoryid-folderpath--async)
  - [`removeRepositoryIndex` · async](#removerepositoryindexrepositoryid--async)
  - [`noteUris` · async](#noteurisrooturi-paths--async)
- [Saving and changing notes](#saving-and-changing-notes)
  - [`saveNote` · async](#savenoterepositoryid-rooturi-folderpath-filename-text-expectedmodified--async)
  - [`saveNotes` · async](#savenotesrepositoryid-rooturi-folderpath-filenames-texts-expectedmodified--async)
  - [`renameNote` · async](#renamenoterepositoryid-rooturi-folderpath-from-to-text--async)
  - [`deleteNote` · async](#deletenoterepositoryid-rooturi-folderpath-filename--async)
  - [`trashNote` · async](#trashnoterepositoryid-rooturi-folderpath-filename-trashpath--async)
  - [`moveNote` · async](#movenoterepositoryid-rooturi-filename-frompath-topath--async)
  - [`planNoteUpdate` · async](#plannoteupdaterepositoryid-folderpath-previousfilename-previoustitle-title--async)
  - [`createNote` · async](#createnoterepositoryid-folderpath-title-note--async)
  - [`updateNote` · async](#updatenoterepositoryid-request--async)
  - [`renameFolder` · async](#renamefolderrepositoryid-rooturi-path-newname--async)
  - [`removeFolder` · async](#removefolderrepositoryid-rooturi-path-dropversions--async)
- [Notes: text, names and links](#notes-text-names-and-links)
  - [`composeNote` · sync](#composenotetags-propertiesjson-invalidfrontmatter-rawfrontmatter-body--sync)
  - [`decomposeNote` · sync](#decomposenotecontent--sync)
  - [`sanitizeFilename` · sync](#sanitizefilenametitle-extension--sync)
  - [`uniqueFilename` · sync](#uniquefilenameexisting-stem-extension-current--sync)
  - [`titleTaken` · sync](#titletakenexisting-title-current--sync)
  - [`hasLinkBreakingChars` · sync](#haslinkbreakingcharstitle--sync)
  - [`mergeNote` · sync](#mergenotebase-mine-theirs--sync)
  - [`findBacklinks` · async](#findbacklinksrepositoryid-titles-aliases-paths-targetpath--async)
  - [`findMentions` · async](#findmentionsrepositoryid-titles-aliases-paths-targetpath--async)
  - [`linkMentions` · async](#linkmentionstext-title-aliases--async)
  - [`resolveLinks` · async](#resolvelinksrepositoryid-titles-aliases-paths-selfpath-texts--async)
  - [`renameLinksInBodies` · async](#renamelinksinbodiestitles-aliases-paths-folders-resolvefolders-targetpath-newtitle-bodies--async)
  - [`planHeadingRenames` · async](#planheadingrenamesrepositoryid-titles-aliases-paths-previous-next-path--async)
  - [`renameHeadingLinksInBodies` · async](#renameheadinglinksinbodiesrepositoryid-titles-aliases-paths-targetpath-renames-bodies-bodypaths--async)
  - [`outgoingLinks` · async](#outgoinglinksrepositoryid-titles-aliases-paths-content-selfpath--async)
  - [`renderTemplate` · sync](#rendertemplatecontent-title-moment-language-dateformat-timeformat--sync)
  - [`formatDate` · sync](#formatdatemoment-language-pattern-fallback--sync)
  - [`checkTitleFormat` · sync](#checktitleformatpattern-language--sync)
  - [`adjacentDailyTitle` · sync](#adjacentdailytitletitles-current-pattern-previous-language--sync)
- [Search](#search)
  - [`searchOpen` · async](#searchopenrepositoryid-rooturi-requestjson--async)
  - [`searchStep` · async](#searchstepid-size--async)
  - [`parseSearchQuery` · sync](#parsesearchquerysource--sync)
  - [`searchSnippets` · sync](#searchsnippetsquery-matchcase-content-limit--sync)
  - [`searchClose` · sync](#searchcloseid--sync)
  - [`searchWarm` · async](#searchwarmrepositoryid-rooturi-folderpaths--async)
- [Version history](#version-history)
- [Repository state files](#repository-state-files)
- [Android storage](#android-storage)
<!-- /toc -->

The functions the JavaScript app calls. They are defined in Kotlin (`packages/repository-engine`, see [Kotlin layer](kotlin-layer.md)) and exposed as one Expo module:

```js
import RepositoryEngine from '@notes/repository-engine'

const stats = await RepositoryEngine.indexRepository(repositoryId, '')
```

Functions marked *async* return a promise. Functions marked *sync* return directly.

## Parameters used everywhere

| Parameter | Meaning | Example |
|---|---|---|
| `repositoryId` | Random id of the repository. Selects which index to use. | `'9f1c…'` |
| `rootPath` | Absolute path of the repository root. Registered once with `openRepository`; every other call finds it by `repositoryId`. | `'/storage/emulated/0/Documents/notes'` |
| `folderPath` | Folder inside the repository. Empty string is the root. | `''`, `'Work'`, `'Work/2026'` |
| `filename` | Note file name inside that folder, with extension. | `'Plan.md'` |
| `notePath` | Folder path and filename joined with `/`. The note's name. | `'Work/2026/Plan.md'` |
| `expectedModified` | The modified time (ms) you last saw for the note, or `null` when creating. Lets the engine detect edits made elsewhere. | `1733500000000` |

## Indexing

### `indexRepository(repositoryId, folderPath)` · async

Scans a folder and updates the index with new, changed and removed notes. Progress arrives as `onIndexProgress` events (`{ repositoryId, folderPath, done, total }`).

Returns `{ total, added, updated, removed, unchanged, unreadable, scanMs, readParseMs, writeMs }`.

```js
const stats = await RepositoryEngine.indexRepository(id, '')
// { total: 93, added: 0, updated: 2, removed: 1, unchanged: 90, unreadable: 0, … }
```

### `listIndexedNotes(repositoryId)` · async

Which notes the index knows. Returns three parallel arrays `{ folderPaths, filenames, modified }`: position `i` of each describes the same note.

```js
const { folderPaths, filenames, modified } = await RepositoryEngine.listIndexedNotes(id)
// folderPaths[0] = 'Work', filenames[0] = 'Plan.md', modified[0] = 1733500000000
```

### `listNoteMetadata(repositoryId, folderPaths)` · async

The metadata of every note in the given folders, as one JSON string: an array of `{ folderPath, filename, title, createdAt, updatedAt, tags, inlineTags, properties, linkTexts, invalidFrontmatter, rawFrontmatter }`. This is how the app builds its note list without reading the files.

```js
const notes = JSON.parse(await RepositoryEngine.listNoteMetadata(id, ['', 'Work']))
```

### `queryIndex(repositoryId, sql, params)` · async

Runs a read-only SQL statement on the index. `sql` uses `?` placeholders and `params` fills them in order. Returns `{ columns, values }` where `values[c][r]` is column `c` of row `r`.

```js
const { columns, values } = await RepositoryEngine.queryIndex(
  id,
  'SELECT title FROM notes WHERE sort_key > ? LIMIT 10',
  ['41']
)
```

### `markNotesStale(repositoryId, folderPath, limit)` · async

Development helper. Forgets the modified time of up to `limit` notes so the next sync re-reads them. Returns how many were marked.

### `deleteFolderIndex(repositoryId, folderPath)` · async

Drops a folder, its subfolders and their notes from the index. Files are untouched.

### `removeRepositoryIndex(repositoryId)` · async

Deletes the whole index file of a repository (used when forgetting it).

### `noteUris(repositoryId, paths)` · async

Converts note or folder paths into Android document locations, in the same order.

```js
const [uri] = await RepositoryEngine.noteUris(repositoryId, ['Work/2026/Plan.md'])
```

## Saving and changing notes

All of these update files, the index and the version history together.

### `saveNote(repositoryId, folderPath, filename, text, expectedModified)` · async

Writes one note. `text` is the complete file content. Returns one of:

| `status` | Extra fields | Meaning |
|---|---|---|
| `'saved'` | `modified`, `size` | Written. Remember `modified` for the next save. |
| `'conflict'` | `diskModified` | The file changed since `expectedModified`. Nothing was written. |
| `'missing'` | | Expected an existing file, none found. |
| `'failed'` | | Could not write. |

```js
const result = await RepositoryEngine.saveNote(
  id, 'Work', 'Plan.md', '# Plan\n\nShip it', lastModified
)
if (result.status === 'saved') lastModified = result.modified
if (result.status === 'conflict') showMergeDialog(result.diskModified)
```

Create a new note with `expectedModified = null`: if the file already exists the result is a conflict.

### `saveNotes(repositoryId, folderPath, filenames, texts, expectedModified)` · async

Same as `saveNote` for several notes of one folder. The three arrays line up by position. Returns one result per note, in order.

```js
await RepositoryEngine.saveNotes(id, 'Work', ['A.md', 'B.md'], [textA, textB], [null, 1733500000000])
```

### `renameNote(repositoryId, folderPath, from, to, text)` · async

Renames a note: writes `to` with `text`, moves its history, removes `from`. `from` and `to` are filenames in `folderPath`. Returns a save result; `'conflict'` means `to` already exists.

```js
await RepositoryEngine.renameNote(id, 'Work', 'Plan.md', 'Roadmap.md', newText)
```

### `deleteNote(repositoryId, folderPath, filename)` · async

Deletes the file and its index row. A file that is already gone is not an error.

### `trashNote(repositoryId, folderPath, filename, trashPath)` · async

Moves the note to the trash folder instead of deleting it. `trashPath` is the trash folder path (for example `'.trash'`). If the name is taken it becomes `Plan (2).md`. Returns the final filename.

```js
const finalName = await RepositoryEngine.trashNote(id, 'Work', 'Plan.md', '.trash')
```

### `moveNote(repositoryId, filename, fromPath, toPath)` · async

Moves a note to another folder of the same repository. `fromPath` and `toPath` are folder paths. Returns `{ status, modified, size }` with `status` `'moved'`, `'targetExists'` (a note with that name is already there; nothing moved) or `'sourceMissing'`.

```js
const r = await RepositoryEngine.moveNote(id, 'Plan.md', 'Work', 'Archive')
```

### `planNoteUpdate(repositoryId, folderPath, previousFilename, previousTitle, title)` · async

Decides the file name for an edited note. Returns `{ status: 'planned', filename, path, renamed, modified }` (`modified` is `null` if the file is gone) or `{ status: 'duplicateTitle' }` when another note owns the title.

### `createNote(repositoryId, folderPath, title, note)` · async

Creates a note with a free file name. `note` is `{ body, tags, propertiesJson, rawFrontmatter, invalidFrontmatter }`. Returns `{ filename, path, saved }` with `saved` shaped like the `saveNote` result.

### `updateNote(repositoryId, request)` · async

Saves an edited note, merging outside edits first. `request` is a JSON string (Expo cannot pass nulls inside nested objects) with `folderPath`, `previousFilename`, `previousTitle`, `knownModified`, `plan` (`{ filename, path, renamed, modified }`), `draft` and `original` (note parts), `hasBase`, and the history limits (`maxVersions`, `maxAgeMs`, each `null` to use the core default of 200 versions and no age limit); the id and time of the history entry for kept text are generated natively. Returns `{ saved, merged, keptVersionFailed }`; `merged` is the note parts that were written when the disk text was merged, else `null`.

### `renameFolder(repositoryId, path, newName)` · async

Renames a folder. `path` is its current path and `newName` only the new last segment (`'Projects'`, not `'Work/Projects'`). Returns `{ path }`: the new path.

```js
const { path } = await RepositoryEngine.renameFolder(id, 'Work', 'Projects')
// path === 'Projects'
```

### `removeFolder(repositoryId, path, dropVersions)` · async

Deletes a folder with everything in it. With `dropVersions` true the history of its notes is deleted too.

## Notes: text, names and links

### `composeNote(tags, propertiesJson, invalidFrontmatter, rawFrontmatter, body)` · sync

Builds file text from its parts. `tags` is a list, `propertiesJson` a JSON string of the properties, `rawFrontmatter` the original YAML (kept as is while tags and properties did not change), `invalidFrontmatter` the raw text of a front matter that did not parse (or `null`), `body` the note text.

```js
const text = RepositoryEngine.composeNote(['todo'], '{"status":"draft"}', null, null, '# Plan')
```

### `decomposeNote(content)` · sync

The reverse. Returns `{ body, tags, propertiesJson, invalidFrontmatter, rawFrontmatter }`.

### `sanitizeFilename(title, extension)` · sync

Makes a safe file name from a title: characters that are not allowed become spaces, ends are trimmed and reserved names (`CON`, `NUL`…) get a `_`. An empty result becomes `'Untitled'`. It returns the name **without** the extension; `extension` is only used to leave room for it in the length limit (255 bytes).

```js
RepositoryEngine.sanitizeFilename('Plan/2026', '.md') // 'Plan 2026'
RepositoryEngine.sanitizeFilename('', '.md')          // 'Untitled'
```

### `uniqueFilename(existing, stem, extension, current)` · sync

First free name. `existing` are the names already in the folder, `stem` the wanted name, `extension` is appended to the result (`''` when `existing` holds names without extension), `current` the name of the note being renamed (it may keep its own name) or `null`. Comparison ignores case and Unicode normalization differences.

```js
RepositoryEngine.uniqueFilename(['Plan.md'], 'Plan', '.md', null) // 'Plan (2).md'
RepositoryEngine.uniqueFilename(['Plan'], 'plan', '', null)       // 'plan (2)'
```

### `findBacklinks(repositoryId, titles, aliases, paths, targetPath)` · async

Paths of the notes that link to `targetPath`, computed entirely natively: the index resolves every link target and narrows the candidates, and the core reads their bodies in parallel. `titles`, `aliases` (a list per note) and `paths` line up by position and describe only the notes the index may not reflect yet (new, edited or renamed), plus the target when its title in memory differs from the index; they override the indexed entries and are always checked as candidates.

```js
await RepositoryEngine.findBacklinks(id, ['Plan'], [['Roadmap']], ['Work/Plan.md'], 'Work/Plan.md')
```

### `findMentions(repositoryId, titles, aliases, paths, targetPath)` · async

Paths of the notes that mention the title or an alias of `targetPath` in plain text (outside links, code and tags, on word boundaries), computed natively like `findBacklinks` and with the same arguments. Notes that already link to the target are excluded.

```js
await RepositoryEngine.findMentions(id, ['Plan'], [['Roadmap']], ['Work/Plan.md'], 'Work/Plan.md')
```

### `linkMentions(text, title, aliases)` · async

Turns the plain mentions of `title` and `aliases` in `text` into wiki links (`[[Title]]`, or `[[Title|original]]` when the match differs). Links and code are left untouched.

### `resolveLinks(repositoryId, titles, aliases, paths, selfPath, texts)` · async

Resolves wiki link texts (`Folder/Title`, `Title#Heading`, `#Heading`) against the index, one `{ path, target, anchor }` per text, in order. `path` is `null` when no note matches. Matching follows the core rules: title before alias, NFC and case insensitive, the folder in the text breaks ties between duplicate titles, and `#Heading` alone points at `selfPath`. `titles`, `aliases` and `paths` are the overlay of notes the index may not reflect yet, as in `findBacklinks`.

```js
await RepositoryEngine.resolveLinks(id, [], [], [], 'Work/Plan.md', ['Roadmap#Q3', '#Goals'])
```

### `renameLinksInBodies(titles, aliases, paths, folders, resolveFolders, targetPath, newTitle, bodies)` · async

Rewrites links after a rename. The first four arguments describe the notes as above, `resolveFolders` is the optional folder map used to disambiguate (or `null`), `targetPath` the renamed note, `newTitle` its new title and `bodies` the texts to rewrite. Returns the new texts in the same order.

### `planHeadingRenames(repositoryId, titles, aliases, paths, previous, next, path)` · async

Compares the headings of the saved note `path` before (`previous`) and after (`next`). Returns `{ renames: [{ from, to }], rewritten }`: headings renamed in place (same position and level, code ignored) and `next` with its own `#Heading` links updated, or `null` when no link changed. No renames when a heading was added or removed.

### `renameHeadingLinksInBodies(repositoryId, titles, aliases, paths, targetPath, renames, bodies, bodyPaths)` · async

Updates the `[[Note#Heading]]` links to the renamed headings of `targetPath` in other notes. `renames` is a list of `[from, to]` pairs. Each body is resolved against its own path in `bodyPaths`, so a bare `[[#Heading]]` in another note is left alone. Returns the new texts in order.

### `outgoingLinks(repositoryId, titles, aliases, paths, content, selfPath)` · async

Links of a note text, in order of appearance and without repeats: `{ key, path, title }`. `path` is `null` for missing notes (`key` is `missing:` plus the lowercase name). Links to the note itself, to attachments and inside code are skipped.

### `renderTemplate(content, title, moment, language, dateFormat, timeFormat)` · sync

Replaces `{{title}}`, `{{date}}` and `{{time}}` in a template. `moment` is `[year, month, day, hour, minute, second, weekday, millisecond, offset]` (month 1-12, weekday 0 = Sunday, local time, `offset` in minutes east of UTC); `language` is an app language code (`es`, `pt`…); a region suffix is ignored and an unknown language writes in English. Names, ordinals, AM/PM and digits come from the engine's language tables, generated from Moment.js (`npm run gen:locales`), so results match Obsidian. `dateFormat` and `timeFormat` are the defaults (empty means `YYYY-MM-DD` and `HH:mm`); `{{date:FORMAT}}` and `{{time:FORMAT}}` override them once. Tokens (Moment.js): `L LL LLL LLLL LT LTS l ll lll llll`, `Y YYYYY YYYYYY YYYY YY y yy yyy yyyy yo N NN NNN NNNN NNNNN W WW Wo w ww wo e GG GGGG GGGGG gg gggg ggggg S… (1 to 9 digits) X x Z ZZ Q Qo MMMM MMM MM Mo M DDDD DDDo DDD DD Do D dddd ddd dd do d E HH H kk k hh h mm m ss s A a`, `[text]` stays literal. Unknown variables are left as they are; an invalid `moment` returns the content unchanged.

```js
RepositoryEngine.renderTemplate('{{date:dddd}}', 'Plan', moment, names, '', '')
```

### `formatDate(moment, language, pattern, fallback)` · sync

Formats a date with the same tokens as `renderTemplate`. An empty `pattern` uses `fallback`; an invalid `moment` returns an empty string.

### `checkTitleFormat(pattern, language)` · sync

Checks a note-name format: `'no_date_token'` when it has no date token, `'invalid_chars'` when its literal text has a character a file name cannot hold (`\ : * ? " < > |`), `'invalid_path'` when a `/`-separated folder name is empty, `.` or `..`, `''` when it is valid or empty. Long-format tokens (`L LL LLL LLLL LT LTS` and their lowercase forms) are expanded for `language` before checking. A `/` in the format separates folders; the last part is the note name.

### `adjacentDailyTitle(titles, current, pattern, previous, language)` · sync

Title of the closest earlier (`previous`) or later daily note among `titles`, ordered by the date each title holds under `pattern` (an empty or invalid pattern means `YYYY-MM-DD`). With a `/` in the pattern only the part after the last `/` (the note name) is read, so navigation stays inside one folder. `language` selects the names, as in `formatDate`. Every token can be read: the date comes from the year (`YYYY YY Y`, or an era name plus `y`), the month (`M MM Mo MMM MMMM`, or `Q Qo`), the day (`D DD Do`) or the day of the year (`DDD DDDD DDDo`), or from a week (`W w`, week years and weekdays); weekday names must match but do not change a date given by month and day. Hour (`H h k` with `A a`), minute, second and fractions refine the order, and `X`/`x` order by instant. The offset (`Z ZZ`) is read and ignored. Any 0 to 3 letter suffix after an ordinal number is accepted. Long formats (`L LL LLL…`) are expanded first; a format that would hold `:` or `/` in the note name is invalid and reads as `YYYY-MM-DD`. A format without a year orders by month and day only. The result is `''` when there is no neighbour or `current` does not match.

```js
RepositoryEngine.adjacentDailyTitle(['31-12-2025', '02-01-2026'], '02-01-2026', 'DD-MM-YYYY', true, 'en')
// '31-12-2025'
```

### `titleTaken(existing, title, current)` · sync

True when another note in the folder already has the file name this title would produce. `existing` are the file names, `current` the note being renamed (or `null`).

```js
RepositoryEngine.titleTaken(['Plan.md'], 'plan', null) // true
```

### `hasLinkBreakingChars(title)` · sync

True when the title has `#`, `^`, `[` or `]`, which break wiki links.

### `mergeNote(base, mine, theirs)` · sync

Three-way merge of a note changed on disk while open. Each argument is `{ body, tags, propertiesJson, rawFrontmatter, invalidFrontmatter }`: the last known text, the draft and the file on disk. Returns the same fields merged, plus `lostText`: `true` when both sides rewrote the same lines, in which case the draft is kept.

```js
const merged = RepositoryEngine.mergeNote(base, draft, onDisk)
```

## Search

### `parseSearchQuery(source)` · sync

Parses the search text into a query tree and returns it as a JSON string (`{ type, start, end, raw, ... }`, positions in UTF-16 units). It never throws: malformed input produces text nodes. Cheap enough to call on every keystroke.

```js
const ast = JSON.parse(RepositoryEngine.parseSearchQuery('tag:work "exact phrase" -draft'))
```

### `searchOpen(repositoryId, requestJson)` · async

Starts a search and returns an `id`, or `null` when the query is invalid (show no results). `requestJson` is a JSON string: `{ query, sort, folderPaths, pinned, matchCase, unindexed }` (`query` is the parsed query tree, `pinned` the pinned note paths, `unindexed` notes the app lists but the index does not know yet).

### `searchStep(id, size)` · async

Checks the next `size` candidates. Returns `{ folderPaths, filenames, done, scanned, total }`: the matches of this step, whether the search finished, and progress. Call it until `done` is true.

### `searchSnippets(query, matchCase, content, limit)` · sync

Returns a JSON string `[{ text, ranges }]` with the first `limit` lines of `content` that match the query text, ready to highlight (`ranges` are `[start, end]` UTF-16 positions inside `text`). Returns `[]` when the query has nothing to highlight. The query is parsed and compiled once and cached for the next calls, so calling it per visible result is cheap.

```js
const snippets = JSON.parse(RepositoryEngine.searchSnippets('apple -pear', false, noteText, 3))
```

### `searchClose(id)` · sync

Cancels a search and frees it. Call it when the user leaves or edits the query.

### `searchWarm(repositoryId, folderPaths)` · async

Reads the notes of those folders into the engine's text cache in the background so the first search is fast.

```js
const id = await RepositoryEngine.searchOpen(repoId, JSON.stringify(request))
let step
do {
  step = await RepositoryEngine.searchStep(id, 200)
  show(step.folderPaths, step.filenames)
} while (!step.done)
RepositoryEngine.searchClose(id)
```

## Version history

`repositoryId` and `notePath` select the note; the history is one JSON file per note.

| Function | Parameters | What it does |
|---|---|---|
| `versionsRead` | `repositoryId`, `notePath` | Returns the history JSON, or `null` if none. |
| `versionsWrite` | `repositoryId`, `notePath`, `json` | Replaces the history. |
| `versionsDelete` | `repositoryId`, `notePath` | Deletes the history. |
| `versionsCommit` | `repositoryId`, `notePath`, `title`, `content`, `maxVersions`, `maxAgeMs` | Adds a version unless nothing changed. The id and the time are generated natively. `maxVersions` is the most to keep and `maxAgeMs` the oldest to keep (0 = no limit); pass `null` for either to use the core default (200 versions, no age limit). |
| `versionsMigrateLegacy` | `repositoryId`, `folderPath` | Moves old per-folder history files into `.notes/`. |

```js
await RepositoryEngine.versionsCommit(
  id, 'Work/Plan.md', 'Plan', text, 200, 0
)
```

## Repository state files

`name` is the file name inside `.notes/` (for example `'pinned.json'`).

| Function | Parameters | What it does |
|---|---|---|
| `stateRead` | `repositoryId`, `name` | File content, or `null`. |
| `stateWrite` | `repositoryId`, `name`, `json` | Writes it. |
| `stateDelete` | `repositoryId`, `name` | Deletes it. |

```js
const pinned = JSON.parse((await RepositoryEngine.stateRead(repositoryId, 'pinned.json')) ?? '[]')
```

## Android storage

Everything is addressed by `repositoryId` plus a path inside the repository. JavaScript never builds or stores document locations.

| Function | Parameters | What it does |
|---|---|---|
| `listFolder` · async | `repositoryId`, `folderPath` | Direct children of a folder, as columns: names, directory flags, modified times and sizes. |
| `readNotes` · async | `repositoryId`, `paths` | Text of each note, in order. |
| `scanNoteBlocks` · async | `repositoryId`, `path`, `targetBytes`, `maxBytes` | Block index of a note: `size`, `modified`, `bodyStart`, `blocks` (`start`, `end`, `firstLine`, `lineCount`, `forced`, byte offsets, and `footnotes`: for each footnote the block references, its `index` in the note and `before`, the references in earlier blocks), `definitions` (`footnote`, `start`, `end`) and `footnotes` (`label`, `references`, `firstBlock`, in order of first reference) and `headings` (`level`, `text`, `block`, the index of the block that holds it, in outline order). Or `problem` when the note cannot be read. |
| `openReadDocument` · async | `text`, `targetBytes`, `maxBytes` | A read document: the core keeps the text and its block index while JavaScript holds the object. `columns()` returns the block index as columns (arrays of numbers and strings, not one object per item) so it crosses the bridge compactly. Offsets are in UTF-16 units so they index a JavaScript string. `version`, `bodyStart`, `footnotes` (how many the note references) and `blocks` (`starts` and `lengths`, where each start is the distance from the previous block's start and the length is `end - start`; `firstLines`, `lineCounts` and `forced`, the positions of forced blocks). A reader that does not know `version` must reject the payload. `window(position)` returns `text`, one block followed by only the reference and footnote definitions it uses, and `footnotes`, the `id`, `label` and `before` (references in earlier blocks) of each footnote the block uses; `position` equal to the number of blocks returns the footnote footer, and past it `null`. `footnoteBlock(number)` returns the block of the first reference to a footnote. `heading(anchor, position)` finds a heading by name or by outline position and returns its `block`, `text`, `indexInBlock` and `occurrence`. |
| `listHeadings` · async | `text` | Headings of text already in memory that are drawn, in outline order: `level` and `text` of each. |
| `readNoteRange` · async | `repositoryId`, `path`, `start`, `end`, `expectedSize` | Text between two byte offsets, or `null` when the file size changed, the range is invalid or it cuts a character. |
| `entryInfo` · sync | `repositoryId`, `path` | `{ isDirectory, lastModified, size }` of a file or folder, or `null` if it does not exist. The root path is `''`. |
| `writeNoteFile` · sync | `repositoryId`, `folderPath`, `filename`, `text` | Writes a text file, creating or replacing it. |
| `deleteNoteFile` · sync | `repositoryId`, `folderPath`, `filename` | Deletes a file; a missing file is not an error. |
| `createFolder` · sync | `repositoryId`, `path` | Creates a folder and its parents; an existing folder is not an error. Returns its entry. |
| `deleteFolder` · sync | `repositoryId`, `path` | Deletes a folder and everything in it; a missing folder is not an error. |
| `copyFileIntoFolder` · async | `sourceUri`, `repositoryId`, `folderPath`, `filename` | Copies a picked file (a location from the system image or file picker) into a repository folder and returns its entry. |
| `listAttachments` · async | `repositoryId` | Attachment files of the repository in one walk: `files` (rows sorted by name then folder, each with `id`, `uri`, `folder`, `filename`, `name`, `extension`, `kind`, `mimeType`) and the previewable media as parallel `mediaFilenames` / `mediaUris` (first location wins per filename). |
| `sanitizeAttachmentFolder` · sync | `name` | Folder name without invalid characters; empty, `.` and `..` become `files`. |
| `decodeAttachmentPath` · sync | `path` | `{ location, folderName }` of the attachment setting (`/` repository, `./` same folder, `./name` subfolder, `name` folder). |
| `encodeAttachmentPath` · sync | `location`, `folderName` | The setting path for a location and folder name. |
| `resolveAttachmentTarget` · sync | `location`, `folderName`, `noteFolder` | Repository folder where attachments go for a note in `noteFolder`. |
| `findAttachmentIndex` · sync | `folders`, `filenames`, `target` | Index of the file a link target points to (case-insensitive path suffix), or `null`. |
| `hasDirectAccess` | none (sync) | Whether the app has all-files access. |
| `requestDirectAccess` | none (sync) | Opens the system screen to grant it. |
| `pathFromTreeUri` | `treeUri` (sync) | Absolute path of an Android tree uri (the folder chosen in the system picker, or one stored by older versions), or `null` when it is not on device storage. |
| `storageRoots` | none (sync) | Storage volumes (internal first) as `{ name, path }`, used to tell a storage root from a regular folder. |
| `revokePermissions` | none (sync) | Releases the folder permissions the app holds. |

<!-- nav -->
---

← [JavaScript app](javascript-app.md) · [Documentation](README.md) · [Kotlin layer](kotlin-layer.md) →
<!-- /nav -->

## Repository registry

The native side keeps `repositoryId → rootPath`. JavaScript registers each repository once and then passes only the id.

| Function | Arguments | What it does |
|---|---|---|
| `addRepository` · sync | `rootPath` | Registers a new repository under an id generated natively. Returns `{ id, createdAt }`. |
| `openRepository` · sync | `repositoryId`, `rootPath` | Registers the repository and drops its cached handles. Call it for every stored repository at startup. |
| `renameRepository` · async | `repositoryId`, `newName` | Renames the root directory on disk, updates the registry and returns the new `rootPath`. Fails if the target exists. |
