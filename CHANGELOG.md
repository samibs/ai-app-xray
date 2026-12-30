# Changelog

## [5.1.0] - 2026-12-30
### Added
- `record`: starts the app under `strace` (files, programs, connections, name lookups) without root, or polls `/proc` when strace is missing or the app is already open. Uses Chromium's `--log-net-log` when the app accepts it. An app that refuses is started without it, and the refusal is reported.
- Every finding says what would prove it and what would clear it, and shows what a recording saw.
- Workbook sheets: Recording, Connections, Programs started, Files opened.
### Changed
- "Ask the maker" is now "Able to, not proven", or "Did this" when a recording saw it.

## [5.0.0] - 2026-12-30
### Added
- Command-line program in plain Node.js modules, without outside packages. The single page moved to `web/`.
- Finds installed apps on Linux, Mac and Windows. Tested on Linux only.
- Reports as PDF, page and Excel workbook. History in `checks/`, comparison between versions.
- Reads Umber Finch traces in Claude's data folder.
### Fixed
- Message handlers: a dangerous call only counts when it sits inside the handler. Libraries with the `setImmediate` trick were reported as a backdoor.
- The main program of Electron and Chromium apps is treated as the shared browser engine.
- Lists of websites separated by line breaks no longer count as tracking.
