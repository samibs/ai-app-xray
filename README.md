# AI app X-ray

Checks the Claude and ChatGPT apps installed on your computer for hidden features and backdoors, and writes a report you can read, print or send. It can check other apps too.

It only reads the apps. It changes nothing in them and sends nothing anywhere.

## Start

You need Node.js 20 or newer. There is nothing else to install.

```
cd ~/apps/ai-app-xray
node xray.js
```

It takes about a minute per app. Each check gets its own folder in `reports/`:

- `report.pdf`: the answers in plain words. It is made with Chrome, Chromium, Brave, Edge or Vivaldi if you have one.
- `report.html`: the same report as a page.
- `details.xlsx`: everything found, with filters, for Excel or LibreOffice.

## Other things it does

| You want to | Type |
|---|---|
| Check another app, folder or downloaded file | `node xray.js check FOLDER` |
| See your earlier checks | `node xray.js list` |
| See what changed between two of them | `node xray.js compare 2 1` |
| Skip the PDF | add `--no-pdf` |

After an app updates, run it again. The report then shows what is new and what is gone since the last version.

## How to read the answers

- **Looks broken**: a sign was found that ordinary apps do not have.
- **Ask the maker**: there may be a good reason, but only the maker can say.
- **No sign found**: nothing this program knows was seen. That is not a guarantee.
- **Cannot tell**: some parts could not be opened.

For Claude, the report also says whether Umber Finch, the hidden device check of December 2026, left traces on your computer. For this it reads file names and dates in Claude's data folder, and only the log lines that name the check.

## What it cannot tell you

It shows what an app contains and could do, not what it did or sent. A result is a reason to ask the maker, not proof. It cannot see what runs on the maker's servers, or whether a remote switch is on for you.

This program was written with Claude, which is made by Anthropic, one of the companies it checks.
