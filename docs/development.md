# Development

<!-- toc -->
[Documentation](README.md) · **Contents**

- [Setup](#setup)
- [Run](#run)
- [Checks](#checks)
- [Changing the index schema](#changing-the-index-schema)
- [Testing on a device](#testing-on-a-device)
<!-- /toc -->

How to run, test and change the project.

## Setup

```bash
brew install rustup
rustup default stable
cargo install cargo-ndk
npm install
```

`rust-toolchain.toml` pins the compiler and the Android targets. If `cargo` is not on your `PATH`, use `~/.rustup/toolchains/<channel>-<host>/bin`.

## Run

```bash
npm run android
```

Gradle runs `scripts/build-engine.sh` first (shared libraries and Kotlin bindings go to `packages/repository-engine/android/build/engine`; never commit them). Afterwards `npm start` is enough while only JS changes. `packages/dev-data/` has sample notes.

## Checks

CI runs all of these. The npm scripts run at the root and cover the app and the packages; Jest runs from `apps/mobile`, which also picks up the tests inside `packages/`.

```bash
npm run lint
npm test
npm run audit:dead
npm run audit:dupes
npm run audit:compiler
cargo fmt --all --check
cargo clippy --all-targets -- -D warnings
cargo test
./gradlew :notes-repository-engine:testDebugUnitTest -x lint -PreactNativeArchitectures=arm64-v8a
```

Rust rules: no literals in logic. SQL lives in `index/sql.rs`, regexes in `syntax/patterns.rs`, other markers in the `constants.rs` of their module. Jest does not apply the React Compiler, so a test must check what a hook passes to its callback, not only its result.

## Changing the index schema

1. Edit `crates/core/src/index/sql.rs` (and the writer and reader).
2. Bump `SCHEMA_VERSION`; indexes rebuild on next launch, there are no migrations.
3. If the output changed on purpose, regenerate the contract snapshot and review the diff:

   ```bash
   CONTRACT_UPDATE=1 cargo test -p engine --test contract
   ```

4. Update [Index schema](index-schema.md) and [Engine API](rust-engine.md).

## Testing on a device

```bash
adb shell find /sdcard/Documents/<repository> -name '*.md'
npm run test:maestro
```

Check that a moved note is in its new folder, a trashed one in `<repository>/.trash/`, and with "Delete permanently" a deleted one is gone. The app asks for all-files access before it starts; to see that screen again revoke it with `adb shell appops set --uid com.monospace.notes MANAGE_EXTERNAL_STORAGE deny`. `npm run bench:boot` and `npm run bench:device` measure startup. `npm run bench:open-note` measures how long a note of each size takes to show its first text on a connected device (`VAULT` is the device folder of the open repository, `SIZES_KB` the sizes), and `npm run test:perf` measures the editor decorations on 1 MB and 5 MB notes.

<!-- nav -->
---

← [Search index](index-schema.md) · [Documentation](README.md) · [JavaScript app](javascript-app.md) →
<!-- /nav -->
