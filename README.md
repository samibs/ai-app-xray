# AI app X-ray

Checks the Claude and ChatGPT apps, Claude Code and the Codex command line installed on your computer for hidden features and backdoors, and writes a report you can read, print or send. It can check other apps too.

It changes nothing in the apps and sends no data about you or your computer. A recording starts and stops the app you name.

## Start

You need Node.js 20 or newer. There is nothing else to install.

```
git clone https://github.com/samibs/ai-app-xray
cd ai-app-xray
node xray.js
```

It takes about a minute per app. Each check gets its own folder in `reports/`:

- `report.pdf`: the assessment report, with an executive summary, recommended actions, findings and evidence. It is made with Chrome, Chromium, Brave, Edge or Vivaldi if you have one.
- `report.html`: the same report as a page.
- `details.xlsx`: everything found, with filters, for Excel or LibreOffice.

## Other things it does

| You want to | Type |
|---|---|
| Check another app, folder or downloaded file | `node xray.js check FOLDER` |
| Record what an app does when you leave it alone (Linux) | `node xray.js record claude`, `chatgpt`, `claudecode` or `codex` |
| Record for longer | add `--minutes 60` |
| See your earlier checks | `node xray.js list` |
| See what changed between two of them | `node xray.js compare 2 1` |
| Skip the PDF | add `--no-pdf` |

After an app updates, run it again. The report then shows what is new and what is gone since the last version.

### Programs for the command line

Claude Code and Codex come as one large compiled file. Its texts can be read, its code cannot. A word such as “password” in there can be part of a protection, so such words are not counted as findings. The report says what could not be judged. A recording can still show what the program really does.

## Following new versions

```
node xray.js watch
```

This looks for new versions of Claude and ChatGPT for Linux and Mac at the suppliers' own addresses, and of Claude Code and the Codex command line for Linux and Windows on npm, the public store where both suppliers publish them. Each new one is downloaded to a temporary folder, unpacked, examined and deleted. It is not installed or started by this command.

- **Where a file comes from.** Linux packages must carry the supplier's signature, or they are refused. Packages from npm must carry npm's signature for that name, version and fingerprint. Mac files have no signature that this program can check. They must come from the supplier's address, and are compared with the file Homebrew received.
- **What it remembers.** `history/` keeps the result of every version. A name can therefore be new, back after it was removed, or gone.
- **What it tells you.** `history/README.md` lists every version examined. For a new version it writes a short letter in `history/letters/` when something is worse than before, or new and not explained.

It needs `gpg` and `dpkg-deb` (on Arch: `sudo pacman -S dpkg`). The first time, it also learns from up to three earlier versions, or more with `--back 10`.

On GitHub this is planned every hour on a fresh computer (GitHub can delay or skip a run) that is thrown away afterwards (`.github/workflows/watch.yml`). A letter that needs a person becomes an issue there, marked as not yet checked. The full reports are attached to the run for 90 days.

If GitHub skips its planned runs, a Linux computer that is on can start them instead. This needs the program `gh`, signed in with an account that may start runs in the repository. It does nothing when a run started less than 50 minutes ago.

```
bash hourly.sh on
bash hourly.sh status
bash hourly.sh off
```

### Starting a new version

GitHub also starts the newest Linux version of each app for three minutes, without signing in, and records what it does (`node xray.js try --disposable`). The work is split over separate computers. The one that starts the app can read this repository but not change it. Another one checks the result and saves it in `history/recordings/`.

This shows the first minutes before signing in, and nothing else. A function that waits for an account, a date or a signal from the supplier stays invisible. Mac versions are examined but not started. Do not use this command on your own computer: `node xray.js record claude` is made for that.

It cannot see code that the app downloads after sign-in, and it does not follow the Windows versions of the two desktop apps. It learns names, not new rules: a new kind of trick still needs a person to look at it.

## Recording

A check shows what an app is able to do. A recording shows what it really does by itself: files it opens, programs it starts, and addresses it contacts.

1. Close the app first. The program then starts it, so its first moments are caught too, and closes it at the end.
2. Leave it alone for the 10 minutes. The app may be slow during that time.
3. Read the section "Observed behaviour" in the report.

If the app is already open, it is watched as it is and stays open, but its start is missed. For the full view, install `strace` (on Arch: `sudo pacman -S strace`). Without it, very short actions can be missed. No administrator rights are needed to record.

The report shows which companies received data, who really answers behind each address, and how much was sent. Amounts need the tool `ss`, which most Linux systems have. Messages are encrypted, so a recording shows where data went and how much, and not what was in it. To put names to addresses, the program asks your normal internet name service about names found in the app.

## How to read the results

An app such as Claude Desktop is built to run commands, change files and work with other apps when you agree. That is its job. So every finding is sorted by three questions: is it disclosed, is it under your control, and is it concealed?

- **Hidden or unsafe**: encrypted, disguised or wrongly named, or able to run what an outsider sends.
- **No disclosure found**: not explained on the app's own screens or in the supplier's documents that were consulted. This is not proof of bad intent.
- **Seen, no disclosure found**: the same, and a recording caught the app doing it.
- **Disclosed, limited control**: the supplier says so, sometimes only in general terms, and no simple choice for every user was found.
- **Disclosed, under your control**: part of the job, with an approval or a setting.
- **Ordinary building block**: a normal part of most apps, and not a function.

### Finding features nobody announced

The program also makes a full list of the named parts that can reach the computer: background services, tasks, stored settings, commands between the page and the program, and server requests. It then follows each one to what its code can do. This needs no knowledge of an earlier case.

- **Cover name**: words such as "umber finch" that appear neither on the app's screens nor in the usual vocabulary of software. It is listed with clues, and is not an accusation.
- **Works like a hidden check**: a cover name, a remote switch, and one piece of code that both reads the identity of the computer and sends data. This counts as hidden.
- **Unusual word**: a single word that returns in several names, such as a working name.
- **New since last time**: comparing two versions shows every named part, request and switch that was added or removed.

What it cannot see: parts inside compiled programs, functions that live only on the supplier's servers, and a hidden function with an ordinary name that no other rule recognises.

### Finding outside companies behind the supplier's address

An address such as `s-cdn.anthropic.com` looks like the supplier's own and can still lead to another company. The program looks in three places:

- **Settings in the app** that belong to a known tracking or fraud company but hold another address.
- **The internet name service**, which says who answers at each of the supplier's addresses. Only the names of these addresses are looked up. Use `--offline` to skip this.
- **The app's cache on your computer**, which shows whether such requests were made, when, and whether they carried a page title or an account number. Titles and numbers are counted and never saved. The public edition leaves this part out.

### Reading code that arrives after installation

Parts of Claude and ChatGPT are loaded from the supplier's website when the app opens. They are not in the installed files, and they can change without an update. The program reads the copies in the app's cache and looks in them for:

- **A fingerprint taken by page code**: the name of the graphics card read together with several other details of the computer.
- **A note that warns people not to examine a part.**
- **The reported checks**: Umber Finch, Glistening Summit, and the upload of code changes in ChatGPT.

Scripts that also came with the app are counted once. A script that cannot be read is reported as unread, not as clean. Newer versions of these apps keep the cache in a database that needs Node.js 22.13 or newer.

It also looks for what two of these functions leave behind: the entry that Glistening Summit writes just before it asks Anthropic's server, and the copies of changed files that ChatGPT keeps in `.codex/turn-diff-snapshots`. The files themselves are not opened.

The app's screen texts are read from its own files, so this works for any app. For Claude and ChatGPT, the supplier documents are listed in `src/knowledge/purpose.js` with the date they were last read. A disclosure never clears a part that is concealed. It also does not prove that a function does only what the supplier says.

For Claude, the report also says whether Umber Finch, the hidden device check of December 2026, left traces on the computer. For this it reads file names and dates in Claude's data folder, and only the log lines that name the check.

## Before you share a report

`report.pdf` and `details.xlsx` contain folders, commands and addresses from your computer. They are for internal use.

To publish something, for example on LinkedIn, add `--public`. This also makes `report-public.pdf`: a shorter edition without folders, commands, your own servers, copied code or the supplier's public record. Read it once before you post it.

```
node xray.js record claude --public --prepared-by "Your name"
```

To write the report of an earlier check again: `node xray.js report 1 --public`. The number comes from `node xray.js list`. You can also set `--prepared-for`, `--classification` and `--logo` (SVG, PNG, JPG or WebP). The publisher on the cover is Hexalab. It is set at the top of `src/report/brand.js`.

## What it cannot tell you

Without a recording, it shows what an app contains and could do, not what it did. A result is a reason to look further, not proof. It cannot see what runs on the maker's servers, or whether a remote switch is on for you.

This is an independent project. It is not connected to or approved by Anthropic or OpenAI, and product names belong to their owners. This program was written with Claude, which is made by Anthropic, one of the companies it checks.

## Wrong results, new findings and replies

Every automatic result starts as **not yet checked by a person**. A person then gives the issue the label `confirmed` or `false-alarm`. If a result is wrong, or if you work for a supplier and want to reply, please [open an issue](https://github.com/samibs/ai-app-xray/issues/new/choose). See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[Apache License 2.0](LICENSE), copyright 2026 Sami Bensalah. You may use, change and share it, also in a company, if you keep the notices. The fonts and the word list keep their own licences, listed in [NOTICE](NOTICE). This project is independent of Anthropic and OpenAI.
