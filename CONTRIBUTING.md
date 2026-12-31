# Contributing

## How a result is checked

1. The watcher opens an issue. It has the label `needs-review`, and its text says that nobody has checked it.
2. A person looks at the named files in the same version, and at the supplier's public documents.
3. The issue gets `confirmed` or `false-alarm`, a short comment with the reason, and is closed. `needs-review` is removed.
4. After a false alarm, the rule is corrected and a test is added, so that it cannot come back.

A finding is a reason to ask, not proof of bad intent. Please write about what an app does, not about the people who made it.

## Reporting

Use the forms under [New issue](https://github.com/samibs/ai-app-xray/issues/new/choose). Do not paste private data, account numbers or long pieces of an app's code. The file name and the version are enough.

## Changing the program

Run `npm test`. A new rule needs a test that finds the trick, and a test that leaves an ordinary app alone. Contributions are accepted under the Apache License 2.0.
