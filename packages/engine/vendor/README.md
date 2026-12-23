SQLite 3.54.1 with SQLite3MultipleCiphers 2.8.0, built for WebAssembly (SIMD), unchanged from the project's release:
https://github.com/utelle/SQLite3MultipleCiphers/releases/tag/v2.8.0 (`sqlite3mc-2.8.0-sqlite-3.54.1-wasm-simd128.zip`, sha256 `8a117eed799120ca96e28ae6c5a906d9d12a08261affddbea48513b13e8d0754`).

- `sqlite3.mjs`, sha256 `4eef14ec482818b6261e9df2641cddc8b3e63936df7e59e1fa607e2fe24a7381`
- `sqlite3.wasm`, sha256 `b7c074ce8d2f2ae756793defa3efd3887c961d95f997c8e68d2bcfb3506efd32`

The app is built without the parts of `sqlite3.mjs` that we never start (`apps/web/tools/sqlite.ts`). The file here stays whole.

It is here because it is not on npm. SQLite is in the public domain, SQLite3MultipleCiphers is under the MIT licence, and the glue code is under Emscripten's MIT licence.
A test checks both sums, so an update must change this file too.
