The Android app lives in `apps/mobile`: `app/`, `src/`, `jest/` and `scripts/` paths below are relative to it. `crates/`, `packages/` and `docs/` are at the root, where the npm scripts also run.

# Testing (React Native Testing Library)

- Before writing or changing RNTL tests, read `node_modules/@testing-library/react-native/docs/` (at the root), starting with `guides/llm-guidelines.md`. Trust those docs over memory and follow deprecation notices.
- Import `render`, `renderHook` and `act` only from `@testing-library/react-native`. The project uses the `test-renderer` peer dependency, never `react-test-renderer`.

## Test conventions

- Prefer functional tests: test pure logic and hooks directly; render a component tree only when there is no other way.
- Dependency injection: logic that needs storage or the filesystem is a plain function that receives those capabilities as parameters, not a hook calling `useStorage()` / `useFileStorage()`. Pattern: `src/shared/utils/load-repository-data.js` + `src/shared/hooks/use-repository-data.js`. Tests then use plain fakes.
- Hooks coupled to a Context (`useNotes`, `useTags`): test with `renderHook` inside the real provider, mocking sibling hooks (`useFileStorage`, `useStorage`, `useRepositories`) with `jest.mock`.
- Name `describe` / `test` in BDD style, as sentences about behavior (`describe('delete note')`, `test('removes the note from state')`), never as function names (`describe('deleteNote')`).
- No comments in tests.
- No long lines: break object literals, mock setups and multi-argument calls across lines.
- Before adding a test, remove unused imports, mock fields and variables.

## Code conventions

- Vocabulary: a repository is the root folder the user picks; every directory in it, root included, is a folder (`folderId`, `activeFolder`, `folders`). Notes move only between folders of the same repository.
- The app requires all-files access, so a repository is a real directory: every file operation takes `(repositoryId, relative path)`; the native registry (`openRepository`) maps the id to the absolute `rootPath`. The only URI JS handles is a file picked from the system picker (images, imports) or a `file://` location returned for attachments.
- No comments. Only a short one-liner for a non-obvious constraint or workaround; never describe what the code already says.
- No magic numbers or strings. Put constants in `src/shared/constants/` (several features) or `src/features/<feature>/constants/` (one feature), one file per concern.
- Layout: `src/features/<feature>/` holds what only that feature uses (hooks, utils, constants, components, tests); anything used by two or more features goes in `src/shared/`. The editor splits by runtime: `packages/editor/dom/` (WebView only, no React Native or Expo native imports), `src/features/editor/native/` (app side), `packages/editor/shared/` (both). Code the editor shares with the app lives in `packages/shared` (`@notes/shared`: syntax, utils, constants, tokens); packages never import app code. `scripts/feature-tool.js` moves files and rewrites imports.
- Icons: components in `src/icons/` built on `IconSvg` (`src/ui/icons/icon-svg.js`), 24 by default. Use them directly (`<Check />`) and set size or color with `width` / `height` / `color`; no wrapper component or hook. An icon rendered by Jetpack Compose needs a `.source` XML (see `ComposeIcon`).
- Follow React performance best practices on every change: memoize context `value` with `useMemo`, don't pass new inline functions or objects to memoized children, and use `FlatList` for lists that can grow, never `.map()` in a `ScrollView`.
- Explore code with the codebase-memory MCP graph tools (`search_graph`, `trace_path`, ...) before raw grep.

## Git

- Commit messages: Conventional Commits (`feat`, `fix`, `refactor`, ...), grouped by feature, lowercase English subject only, no emojis, no AI co-author trailer, no body unless asked.
- Never remove working code just to split a commit; split by staging.

## Rust core

- `crates/core` (package `engine`) holds parsing, index and queries, with no platform code. `crates/uniffi` only translates types for Android. Details: `docs/README.md`.
- Before pushing Rust changes (CI runs the same): `cargo fmt --all --check`, `cargo clippy --all-targets -- -D warnings`, `cargo test`.
- No literals in Rust logic: SQL and schema in `crates/core/src/index/sql.rs`, regex and capture-group indexes in `syntax/patterns.rs`, other markers in `syntax/constants.rs`.
- Generated bindings and libraries (`packages/repository-engine/android/build/engine`) are build output; never commit them.
