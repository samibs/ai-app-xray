#!/usr/bin/env bash
# Opens one issue for each letter that needs a person. First recordings only go into history/README.md.
set -euo pipefail
shopt -s nullglob
label() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null; }
label needs-review FBCA04 'Made by the program. Nobody has checked it yet'
label confirmed B60205 'A person checked it and it is true'
label false-alarm 0E8A16 'A person checked it and it is wrong or harmless'
label urgent D93F0B 'It looks hidden or unsafe'
label claude C5DEF5 'About Claude'
label chatgpt C5DEF5 'About ChatGPT'
label false-alarm-report D4C5F9 'Someone says that a result is wrong'
label new-finding D4C5F9 'Someone found something the program does not report'
label supplier-reply D4C5F9 'The company behind the app replies'
# automatic issues from before labels were used
gh issue list --state open --limit 100 --json number,labels,author --jq '.[] | select(.author.is_bot and (.labels | length) == 0) | .number' | while read -r n; do
  gh issue close "$n" --reason 'not planned' --comment 'Closed. This was an automatic result from before results were marked as unchecked. The current results are in history/README.md.'
done
for f in history/letters/*.md; do
  title="$(head -1 "$f" | sed 's/^# //')"
  case "$title" in *'first version seen'|*'first recording'|*'nothing new that matters') continue;; esac
  # the same result again: the earlier issue stays, with whatever a person decided there
  if gh issue list --state all --limit 500 --json title,labels --jq '.[] | select((.labels | length) > 0) | .title' | grep -Fxq -- "$title"; then echo "Already told: $title"; continue; fi
  labels=needs-review
  case "$title" in Claude*) labels+=,claude;; ChatGPT*|Codex*) labels+=,chatgpt;; esac
  case "$title" in *'look at this now') labels+=,urgent;; esac
  { printf '> **Not yet checked by a person.** A program made this result, and it can be wrong. Please do not quote it as a fact before it carries the label `confirmed`.\n'
    tail -n +2 "$f"
    printf '\nThe full report is at the bottom of this page: %s\n\n### To check\n\n- [ ] The named file is in this version and does what the finding says\n- [ ] It is not part of a common library\n- [ ] The supplier'"'"'s public documents do not explain it\n- [ ] Label it `confirmed` or `false-alarm`, write why, remove `needs-review`, and close it\n' "$RUN"
  } > body.md
  gh issue create --title "$title" --label "$labels" --body-file body.md
done
