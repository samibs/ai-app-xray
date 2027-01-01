#!/usr/bin/env bash
# Starts the watcher on GitHub once an hour from this computer, for as long as the computer is on.
# GitHub has its own hourly plan and sometimes skips it. This only asks GitHub to start; nothing is downloaded or run here.
#   bash hourly.sh on       switch it on and try it once
#   bash hourly.sh off      switch it off and remove it
#   bash hourly.sh status   show the next start and the last results
set -euo pipefail
REPO=samibs/ai-app-xray FLOW=watch.yml NAME=ai-app-xray-watcher
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
UNITS=${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user
stop(){ echo "$*" >&2; exit 1; }
case ${1:-help} in
run)
  # nothing to do when a run started less than 50 minutes ago, whoever started it
  last=$(gh api "repos/$REPO/actions/workflows/$FLOW/runs?per_page=1" --jq '.workflow_runs[0].created_at // "1970-01-01T00:00:00Z"') || stop 'The watcher was not started: GitHub could not be reached, or the sign-in of gh has ended.'
  age=$(( ($(date +%s) - $(date -d "$last" +%s)) / 60 ))
  if (( age < 50 )); then echo "The watcher already started $age minutes ago. Nothing to do."; exit 0; fi
  gh api -X POST "repos/$REPO/actions/workflows/$FLOW/dispatches" -f ref=main >/dev/null || stop 'The watcher was not started: GitHub refused. The sign-in of gh needs write access to the repository.'
  echo 'The watcher was started on GitHub.';;
on)
  command -v systemctl >/dev/null || stop 'This needs systemd.'
  GH=$(command -v gh) || stop 'The GitHub program “gh” is missing. On Arch: sudo pacman -S github-cli   Then: gh auth login'
  gh auth status --hostname github.com >/dev/null 2>&1 || stop 'gh is not signed in. Run: gh auth login   Then run this again.'
  [[ $(gh api "repos/$REPO" --jq .permissions.push) == true ]] || stop "The account in gh may not start runs in $REPO. Sign in with the account that owns it: gh auth login"
  mkdir -p "$UNITS"
  cat >"$UNITS/$NAME.service" <<UNIT
[Unit]
Description=Starts the AI App X-ray watcher on GitHub

[Service]
Type=oneshot
Environment="PATH=$(dirname "$GH"):/usr/local/bin:/usr/bin:/bin"
ExecStart=/usr/bin/env bash "$HERE/hourly.sh" run
TimeoutStartSec=120
UNIT
  cat >"$UNITS/$NAME.timer" <<UNIT
[Unit]
Description=Starts the AI App X-ray watcher every hour

[Timer]
OnCalendar=*:10
RandomizedDelaySec=120
Persistent=true

[Install]
WantedBy=timers.target
UNIT
  systemctl --user daemon-reload
  systemctl --user enable --now "$NAME.timer"
  if ! systemctl --user start "$NAME.service"; then
    journalctl --user -u "$NAME.service" -n 5 --no-pager -o cat || true
    stop 'The timer is on, but the first try failed. The reason is above.'
  fi
  journalctl --user -u "$NAME.service" -n 20 --no-pager -o cat | grep -E '^The watcher' | tail -1 || true
  echo 'The hourly timer is on. To switch it off: bash hourly.sh off';;
off)
  systemctl --user disable --now "$NAME.timer" 2>/dev/null || true
  rm -f "${UNITS:?}/${NAME:?}.timer" "${UNITS:?}/${NAME:?}.service"
  systemctl --user daemon-reload
  echo 'The hourly timer is off and removed.';;
status)
  systemctl --user list-timers "$NAME.timer" --all --no-pager
  journalctl --user -u "$NAME.service" -n 40 --no-pager -o short | grep 'The watcher' || true;;
*) grep -E '^#   bash' "$0" | cut -c5-;;
esac
