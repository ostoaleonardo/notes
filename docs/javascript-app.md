# JavaScript app

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Folder map](#folder-map)
- [Features](#features)
  - [The editor](#the-editor)
- [Providers](#providers)
- [From a screen to a file](#from-a-screen-to-a-file)
- [Main hooks](#main-hooks)
- [Plain functions](#plain-functions)
- [Search](#search)
- [Tests](#tests)
<!-- /toc -->

Everything the user sees and touches. React Native with Expo Router, in `apps/mobile`: `app/` (screens and routes) and `src/` (the code behind them); the paths on this page are relative to it unless they start with `packages/`, which hold the editor and the code it needs ([Repository layout](architecture.md#repository-layout)). It never touches files directly and holds no Android document locations: it calls the [Kotlin module API](kotlin-module-api.md) with the repository root and a path.

```mermaid
flowchart LR
    A["Screens"] --> B["Hooks"]
    B --> C["Contexts"]
    B --> D["Utils"]
    D --> E["Kotlin module"]
```

## Folder map

| Folder | What is there |
|---|---|
| `app/` | Routes (Expo Router): `_layout.js`, `providers.js`, and `(app)/` with the drawer, repositories, settings, connections, image viewer and version history screens. |
| `src/features/<feature>/` | Code used by one feature: `connections`, `drawer`, `editor`, `home`, `repositories`, `search`, `settings`, `share`, `templates`. Each has its own `screens`, `hooks`, `utils` and `constants` as needed. |
| `src/shared/` | Code used by two or more features: `components`, `constants`, `context`, `hooks`, `utils`. |
| `src/ui/` | Generic interface pieces with no app logic (buttons, dialogs, lists, menus, theme). An eslint rule keeps `ui` from importing app code. |
| `src/icons/`, `src/i18n/`, `src/translations/` | SVG icons, translation setup and translated texts. |

Rule of thumb: if only one feature uses a file it lives in that feature; the moment a second feature needs it, it moves to `shared`.

## Features

Each feature owns its screens and logic.

| Feature | Goal |
|---|---|
| `home` | The start screen and the open note |
| `drawer` | Folder tree, note list, sorting, views (notes, templates, tags, files) |
| `editor` | Reading, writing and editing a note (split into `dom`, `native`, `shared`) |
| `search` | Search box, query parsing, results |
| `connections` | Links between notes: backlinks, mentions, graph |
| `repositories` | Adding, choosing, renaming and forgetting repositories |
| `templates` | Note templates |
| `settings` | Preferences |
| `share` | Sharing and importing notes |

Shared code (`src/shared`) holds hooks, contexts, utils and constants used by several features; `src/ui` holds generic interface pieces with no app logic. The editor and the code it needs live in packages: `@notes/editor` (the editor) and `@notes/shared` (markdown syntax, utils, constants and theme tokens). Packages never import app code, and `@notes/shared` never imports the editor.

### The editor

The editor is split by where the code runs:

| Folder | Runs in |
|---|---|
| `packages/editor/dom/` | The editor WebView only. No React Native or Expo native imports. |
| `apps/mobile/src/features/editor/native/` | The app (screens, sheets). |
| `packages/editor/shared/` | Both. |

The WebView cannot call the native module, so the editor receives what it needs (for example resolved links) from the app side.

## Providers

`app/providers.js` wraps the app in providers, outermost first. Each one gives a part of the state to everything inside it.

| Provider | Gives |
|---|---|
| `UtilsProvider` | Shared helpers. |
| `RepositoryProvider` | The repositories, the active one and its folders. |
| `SettingsProvider` | Per-repository settings from `.notes/` (`useSetting`, `useSettings`). |
| `HeadingFontProvider`, `ThemeProvider` | Appearance. |
| `PinnedProvider`, `DrawerStateProvider`, `DailyNoteSettingsProvider`, `RecentNotesProvider` | Pinned notes, drawer state, daily-note settings, recents (each backed by one `.notes/` file). |
| `NoteProvider`, `NotesApiProvider` | The notes of the active repository and the actions on them. |
| `CurrentNoteProvider` | Which note is open. |
| `WidgetsProvider`, `ImportProvider` | Home screen widgets and importing files. |

A provider can use the ones above it, never the ones below.

## From a screen to a file

Example: the user edits a note.

```mermaid
flowchart LR
    A["Editor"] --> B["useAutosave"]
    B --> C["useNotes().updateNote"]
    C --> D["saveNote (Kotlin)"]
    D --> E["Rust engine"]
```

1. The editor changes the draft (`useNoteDraft`).
2. `useAutosave` waits a moment and calls the save.
3. `updateNote` (from `useNotes()`) builds the file text and calls `RepositoryEngine.saveNote` with the last modified time it knows.
4. A `conflict` result means the file changed elsewhere; the app merges the external change instead of overwriting.
5. On `saved`, the new modified time is kept for the next save, and if the title changed the path changes too, so `renamePaths` updates pinned, recents and the rest ([Identity](identity.md#renaming-and-moving)).

## Main hooks

| Hook or function | What it is for | Example use |
|---|---|---|
| `useFolders()` | Repositories, the active one, its folders, add or forget a repository. | list the folders in the drawer |
| `useNotes()` | The notes of the active repository and actions: create, update, move, delete. | `const { notes, updateNote } = useNotes()` |
| `useFileStorage()` | File and folder operations over the native module (scan, read, delete). | scan a repository |
| `useRepositorySync()` | Rescans the repository folders and keeps the folder cache up to date. | runs on start and when the app returns to the foreground |
| `useRenamePaths()` | `renamePaths(from, to)`: rewrites every state path when something is renamed or moved. | rename a folder |
| `useSetting(key)` | Reads and writes one setting. | `const [theme, setTheme] = useSetting(SETTING_KEYS.THEME)` |
| `useAutosave()` | Saves a draft after changes, one save at a time. | the editor |
| `useRedirectWhenMissing()` | Goes Home when the open note disappears. | a deleted folder |

## Plain functions

Business logic that needs storage is written as plain functions that receive what they need as parameters, with a thin hook around them. This makes them testable without rendering. Example: `src/shared/utils/load-repository-data.js` (the function) and `src/shared/hooks/use-repository-data.js` (the hook).

## Search

The search box is parsed in JS into a tree (`src/features/search`), converted by `native-search.js` and sent to the engine (`searchOpen`, then `searchStep` until done). Results arrive in steps, so the list fills in while the search runs.

## Tests

```bash
npm test
```

Jest, with `@testing-library/react-native`. Tests live next to the code in `__tests__/`. Prefer testing plain functions and hooks over rendering components; see `AGENTS.md` for the conventions.

<!-- nav -->
---

← [Development](development.md) · [Documentation](README.md) · [Kotlin module API (`repository-engine`)](kotlin-module-api.md) →
<!-- /nav -->
