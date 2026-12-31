# How it works

Technical notes. The guide for users is in the main README.

## Method

1. **Twelve rules**, judged on behaviour and not on known names: nobody outside can command it; no secret modes; does not plant itself elsewhere; nothing hidden; what you installed is all that runs; no identifying your computer; no examining your security; no watching what you do; no looking in other programs or private files; tracking can be refused; free software is credited.
2. **Hidden content** is found by its bytes. Encrypted data uses all 256 byte values equally. This is tested on whole files, in 32 KB blocks, inside programs, after the end of pictures, and in text inside scripts. A file's contents must match its name.
3. **Possible backdoor** means a message that arrives is run directly as code or as a command. **Hidden switches** lists the feature names the maker can flip, so two versions can be compared. **Possible hidden check** means something is sealed *and* the app has the means to unlock and run it.
4. **What changed** compares each scan with your previous scan of the same app.
5. **Recordings** (Process Monitor on Windows, fs_usage on Mac) show what the app did, including code that was hidden or fetched later.
6. **Proof** is the evidence text, the scanner version and SHA-256 fingerprints, so others can repeat the result.

7. **Company conduct** covers what files cannot show: credit, fair access, patents, unanswered applications, and testing without notice. Each claim in a case is rated separately (confirmed, reported, not proven, goes too far, needed for fairness) and carries its own source. Each case also states where the company stands, and gives a ready letter so the company can answer first.
8. **Quiet changes**: compare your original file with what an AI returned, to see what it removed or altered.

## Remote switches
Claude, and apps using Statsig, replace a feature name by a number computed from it (`h = h*31 + character`, 32 bits). The scanner collects the numbers (`__gb__123`, `fn("123")`, `x="123"`), does the same sum on every name found in the files, and puts names back where they match. For the rest it shows the exported function name and nearby words. These are clues, not proof. Switches used only inside compiled programs, or added by the server without appearing in the code, cannot be listed.

Claude Desktop 19.56994.1 (Linux): 4,538 switches, 660 with their name, 604 with no clue. A separate search for quoted numbers in the same range found only sample tax numbers, an advert ID, icon tables and similar.

## Limits

No scanner catches everything. Code can be fetched after the scan, split into small pieces or written to look innocent. A recording does not show what was inside messages. A result is a reason to look further, not proof of wrongdoing and not a legal finding.

## First check on installed apps (30 December 2026, Linux)
- Claude Desktop 19.56994.1: Umber Finch found (`umber-finch.bin`, 254,789 bytes, SHA-256 `2cc5e41c52ae2337075a7d28574760d62bd96520db93f35fa37d55c605c0d2f1`) and confirmed by reading the code. Presence does not prove it ran.
- Claude Desktop 20.10192.0, same day, main program included: the Umber Finch file, its code names and its switch (4002574122) are gone.
- ChatGPT desktop (Codex 26.1218.51550): no sealed file found. Not read: `webview.asar` (425 MB) and the main program. In the first check of Claude, the main program was not read either.
- False alarms this exposed, now covered by tests: compiled copies beside readable scripts, word and domain lists, a chip-flashing library. The public P-256 number table is recognised only when all 151,552 bytes match.

## First recording (30 December 2026)
Claude Desktop 20.10192.0, rebuilt from the installed files on a test computer, signed out, with connections blocked, 72 seconds. It refuses to start with `--log-net-log`. Its main process reads `/proc/N/cmdline` of the running programs; an empty Electron app does not. The reason was not found. It starts a login shell and reads its environment. It looked up assets-proxy.anthropic.com, claude.ai, downloads.claude.ai and Google's redirector.gvt1.com (Chromium's own spelling dictionary download). A signed-in app will do more.

## Add another app (in `src/knowledge/apps.js`)

Copy a block in the `APPS` list and change its name, how it is recognised, the copy commands, the checks and the sources. The picker, scanner, report, self-test and web search all read from that list.

## Add a conduct case (in `src/knowledge/cases.js`)

Add a block to `CASES`. Every claim needs a source, the maker's side belongs in the case, and the same standard applies to every company. Cases are a snapshot: recheck the sources and update the date before publishing.

## Code map
- `xray.js`: the commands. `src/check.js`: one check from start to finish.
- `src/files.js`: opens files read-only and does not follow links. `src/scan/engine.js`: reads files and archives and records signs.
- `src/rules.js`: turns signs into the answers. `src/knowledge/`: apps, texts and company cases.
- `src/outside.js`: which outside company answers at an address of the supplier. `src/cache.js`: what the app's own cache shows was sent.
- `src/watch.js`: follows new versions. `src/trial.js`: starts them on a throw-away computer and judges the recording on another one. `src/releases.js`: where they are published, and the proof of origin. `src/memory.js`: what earlier versions carried. `src/keys/openai-linux.asc`: OpenAI's public signing key, copied from github.com/danielbodart/chatgpt-desktop because OpenAI does not publish it separately.
- `src/traces.js`: what Umber Finch leaves on the computer. `src/compare.js`: new and gone.
- `src/record/`: recordings. `strace.js` and `proc.js` read what the system reports, `netlog.js` the app's own log, `signs.js` lists what is worth telling and which finding it proves.
- `src/report/`: the page, the PDF and the workbook, all fed by `content.js`.
- `src/report/brand.js` holds the logo, publisher and fonts (SIL Open Font License, text in `assets/`). `pages.js` reads page positions from a first PDF, so that the second one can show page numbers.
- `src/later.js`, `src/local-storage.js`, `src/sqlite.js`, `src/footprints.js`: read code downloaded after installation and the traces that reported checks leave on the computer.

There are no outside packages. The PDF is printed by an installed browser. The workbook stores all text as text, so nothing copied from an app can act as a formula, and the page escapes everything it shows.
