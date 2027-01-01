# Changelog

## 8.8.4

- Shows after a recording who received data and how much, and says what a recording of an app that was already open cannot show.
- Recognises Datadog and Anthropic by their address ranges when no name was found.
- Asks the name service a few questions at a time, the important names first, and says why when it gives no answer.

## 8.8.3

- Says when a rule about page titles was already there while titles were still being sent.
- Says when the planned next run of the second device check has passed without a new one.
- Explains that the second device check uses the same address at Anthropic as Umber Finch, and gives advice for it.
- The folder of a ChatGPT report is called ChatGPT.

## 8.8.2

- Adds `hourly.sh`, which starts the watcher on GitHub every hour from a computer that is on.
- Reads all downloaded scripts in the cache, in portions. Before, a well-used app had more than half of them skipped.
- Shows on which days page titles went to an outside company, and how many requests came after the last one.
- Shows the scripts that start Sift with the days on which they were downloaded, also when Sift’s own script is no longer in the cache.
- Names the ChatGPT desktop app “ChatGPT”. Its package calls itself “Codex”, like the command line.
- An outside company with several addresses is counted once.

## 8.8.1

- Says more carefully what a rule near the start of Sift does and does not show.

## 8.8.0

- Reads the supplier's own script that starts Sift, as far as the app's cache holds it: what it hides in page addresses, whether it has a rule for chat titles, whether it passes the account number, and whether the supplier's staff are exempt. Only these facts are kept, not the code.
- Public record: two more findings by an independent tester, with what could and could not be confirmed.

## 8.7.2

- Public record: Anthropic admitted that it sent chat titles and page addresses to Sift by mistake. The questions that its notice leaves open are listed.

## 8.7.1

- No issue is opened when a new version brings nothing that matters.
- Names inside the test computer’s own network are not counted as addresses.

## 8.7.0

- Checks and follows two more programs: Claude Code and the Codex command line, for Linux and Windows. The Linux versions are also started and recorded, in a terminal and without signing in.
- New signs for Claude Code: it looks for swear words, and it tells the assistant to keep a note from the user.
- The function that sent code changes from ChatGPT is looked for in the Codex command line too.
- These programs are compiled, so words in their texts are not counted as proof of what they do. The report says what could not be judged.
- Downloads from npm are accepted only with npm's signature.

## 8.6.2

- Public record: OpenAI confirmed that ChatGPT sent code changes against the privacy setting, and switched it off.
- Public record: the swear-word check in Claude Code, with what we could and could not confirm in the official file.

## 8.6.1

- Recognises every kind of fixed value in the script.

## 8.6.0

- Explains every field that Sift receives in plain language, sorted by subject. The meaning is read from Sift's own script in the app's cache, so it stays right when the script changes. A field that the script does not explain is shown as unexplained.
- Names what the script can also send but did not, such as the account number before signing in.

## 8.5.2

- Quick connections (QUIC) are marked: what they received is “not measured” instead of zero, and the small messages that confirm a download are not counted as data sent.
- An address is named only when it is certain. Otherwise all the candidates are shown.

## 8.5.0

- Shows who received data during a recording and how much: one bar for each company, and a table with every address, who really answers there, and the amounts sent and received.
- Names each secure connection from its own first message, which is more exact than looking the address up afterwards.
- Follows every address that was used to the company that answers it. An outside tracking or fraud company behind the supplier's name is reported by itself, also when it was not known before.
- A public report names only the supplier and well-known companies, never the reader's own servers.
- Recognises New Relic, Dynatrace and Adobe Analytics.

## 8.4.0

- Published under the Apache License 2.0.
- Results in `history/` name the file and the finding. Pieces of the apps' own code are no longer stored there.
- Shows the names of the fields that a tracking or fraud company receives. The values are not kept.
- An issue is opened only when something needs a person. It starts as “not yet checked by a person” and carries labels.
- Forms for reporting a wrong result or a new finding, also for the suppliers.

## 8.3.1

- The make and model of a computer are no longer called an ID that is unique to it.
- An outside company behind the supplier's own name is listed as another company, also in recordings.
- Finds the cache of ChatGPT for Linux, and reads the place of the cache from the recording.
- Random parts of addresses no longer count as new.

## 8.3.0

- Each new Linux version is also started on GitHub, on a computer that is thrown away, without signing in. The first three minutes are recorded: addresses, programs, files, and the code it downloads after starting.
- The computer that starts an app cannot change the repository. Another one checks its result before it is saved.
- `history/README.md` shows what each version did when it was started. A letter tells what it did for the first time.

## 8.2.1

- Opens Brotli, deflate and Zstandard data inside scripts and files, and reads what is in it. ChatGPT was wrongly reported because of a compressed word list from the public `brotli` library.
- The code-change upload of ChatGPT is recognised only by the exact name of its event. The earlier search also matched ordinary usage records.
- A list of versions with several signatures is accepted when the expected one is among them.

## 8.2.0

- `node xray.js watch` follows the published versions of Claude and ChatGPT for Linux and Mac. It downloads each new one, proves where it came from, examines it and deletes the download. Nothing is installed or started.
- It remembers every name seen in every version. A new version is told apart in three ways: never seen before, back after it had been removed, and gone.
- Notices a version that was replaced without a new number, and a Mac file that differs from the one Homebrew received.
- `.github/workflows/watch.yml` runs this every three hours on GitHub and opens an issue when something is new and not explained.

## 8.1.1

- Removed the web page. The program is now the only version.

## 8.1.0

- Reads code that the app downloaded after installation, from its cache, and examines it like the installed code.
- Finds fingerprints taken by page code, whatever they are called, and notes that warn people not to examine a part. Both rules find the second device check of Claude (Glistening Summit) in version 19.56994.1. None of nine ordinary applications was reported.
- New documented cases: Glistening Summit, and code changes sent by ChatGPT for Mac. The Sift case now covers the reported test in a private window.
- Shows whether Glistening Summit started on this computer, and whether ChatGPT keeps copies of changed files.
- Fixed: the cache and the page storage of the newest browser versions are databases. Version 8.0.0 found nothing in them and said so as if the cache were clean.
- The web page now uses the program's own code, so both give the same result.

## 8.0.0

- Finds outside companies that receive data under the supplier's own address. Version 7 and earlier missed this: Claude is set up to use the fraud-check company Sift through `s-cdn.anthropic.com`.
- Asks the internet name service who answers at the app's addresses. `--offline` skips it.
- Reads the app's cache to show which of these companies were contacted on this computer. It never saves titles or account numbers.
- New principle: it says which companies receive data. New section and sheet: Outside companies. New documented case: Sift.

## 7.0.0

- Finds features nobody announced, without knowing their names. It lists every named part that can reach the computer, follows it to what its code can do, and reports cover names, unexplained requests and parts built like a hidden check.
- Tested without the Umber Finch rule on the version that carried it: that part ranks first of 875. The method was written after the case was known.
- Tested on ordinary applications of other suppliers, four of them never used while writing the rules: none was reported as a hidden check.
- Remote settings with a cover name are marked in the workbook. New sheets: Named parts, Unusual words.
- A comparison of two versions now shows added and removed parts, requests and cover names.
- Fixed: compressed drawings inside an app were reported as scrambled data.

## 6.0.0

- Tells an app's real job from something hidden. Every finding is sorted by three questions: is it disclosed, is it under the user's control, and is it concealed?
- Reads the app's own screen texts as evidence of what it tells its user. A text about one ability does not cover another.
- Lists supplier documents for Claude and ChatGPT, with what each one says about control.
- The report puts hidden findings first and gives disclosed functions one line each, with source and control.
- Something seen in a recording that the files did not point to is now a finding of its own.
- Fixed: a question about the hardware model was reported as listing programs, and a plain text file as an unknown format.

## [5.3.1] - 2026-12-30
### Added
- The report names the source code address and explains that the test can be repeated.

## [5.3.0] - 2026-12-30
### Changed
- New report design: full cover with logo, contents with page numbers, margin headings and written paragraphs, Source Serif and Source Sans stored inside the file. Colour is kept for confirmed concerns.
- The public edition keeps every finding with its ordinary explanation and recommendation.
### Added
- `--logo FILE` for another logo on the cover.

## [5.2.0] - 2026-12-30
### Added
- Report rebuilt as an assessment: cover, executive summary, recommended actions with owner and timing, numbered findings, method, limits, terms, evidence in an appendix, page headers and numbers.
- `--public` edition, `report` command, and cover details (`--prepared-by`, `--prepared-for`, `--classification`).
- Owners of well-known networks are named from their address range. SSH sessions are explained.
### Changed
- Results are called Concern found, Seen in use, Possible not proven, Could not be checked, No concern found. App-specific and general entries on the same point are merged.
### Fixed
- One short look at a single program no longer counts as "Looked at other running programs".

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
