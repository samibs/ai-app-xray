# AI app X-ray

One HTML page that inspects an AI app's files in the browser and lists locked files, device checks, tracking and remote switches, with evidence. Files never leave the device.

Open `index.html` in a browser and choose an app file. "Search public reports" and "Save this report as a file" only work in the published claude.ai version.

It reads .apk, .vsix, .crx, .msix, .zip, .tgz, .asar and folders. It shows what an app contains, not what it did or sent.

`tests/check_buttons.py` is the Playwright script used to press every button. Its test packages and paths are local, so adjust them before running.
