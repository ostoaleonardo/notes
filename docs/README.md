# Notes

Notes is an Android app that keeps your notes as plain markdown files in a folder you choose. It adds a small database next to them, only to browse and search fast.

## Map

```mermaid
flowchart LR
    A["App"] --> B["Native module"] --> C["Engine"]
    C --> D[("Files + index")]
```

| Part | Language | Where | Details |
|---|---|---|---|
| App: screens, state | JavaScript | `apps/mobile/app/`, `apps/mobile/src/` | [JavaScript app](javascript-app.md): providers, features and how the screens get their data |
| Editor and markdown code | JavaScript | `packages/editor`, `packages/shared` | [Repository layout](architecture.md#repository-layout): what goes where and who may import what |
| Native module: Android files, bridge | Kotlin | `packages/repository-engine` | [Kotlin layer](kotlin-layer.md): how files are read and the engine is hosted<br>[Functions](kotlin-module-api.md): what the app can call, with parameters and examples |
| Engine: parsing, index, saves, search | Rust | `crates/` | [Rust engine](rust-engine.md): modules and functions that parse, index, save and search |
| Data: notes, state, index | files, SQLite | the repository, app storage | [Names and storage](identity.md): how notes and folders are named and what `.notes/` holds<br>[How files are written](file-writes.md): how each kind of file is saved and what happens if the app dies mid-write<br>[Search index](index-schema.md): tables, columns and relations of the database<br>[Read limits](read-limits.md): size and encoding limits when opening, searching and importing text |

How the parts work together: [Overview](architecture.md) follows a note from the editor to disk and back.

## Quick start

Needs Node, Android Studio (emulator or phone with USB debugging) and Rust.

```bash
brew install rustup
rustup default stable
cargo install cargo-ndk
npm install
npm run android
```

The first build compiles the engine and takes a while; afterwards `npm start` is enough while only JavaScript changes. `packages/dev-data/` has sample notes.

Before a pull request:

```bash
npm run lint
npm test
cargo fmt --all --check
cargo clippy --all-targets -- -D warnings
cargo test
```

More: [Development](development.md).
