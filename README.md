# AI app X-ray

One HTML page that inspects **Claude Desktop** and **ChatGPT desktop** in the browser. It answers a list of checks made for each app, then lists general signs (locked files, device checks, tracking, remote switches) with evidence. Files never leave the device. Other AI apps get the general checks.

Open `index.html` in a browser, pick the app and follow "How do I get the folder?". "Search public reports" and "Save this report as a file" only work in the published claude.ai version.

It shows what an app contains, not what it did or sent.

## Add another app

Copy a block in the `APPS` list at the top of the script in `index.html` and change its name, how it is recognised, the copy commands, the checks and the sources. The picker, scanner, report, self-test and web search all read from that list.

## Tests

`tests/check_apps.py` checks both app profiles, automatic recognition and every button added with them. `tests/check_buttons.py` covers the general scanner; its test packages and paths are local, so adjust them first.
