# Changelog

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
