# Decisions

- 2026-12-31 (owner): whatever goes live on Reading Mode must also reach the Windows program by itself. The job "Take in Reading Mode changes" in `reading-mode-trial` does this from `gh-pages` every 10 minutes: it joins, tests and publishes. Changes to how `app.js` loads lesson files, saves notes or draws the top bar can clash with the offline version; then an issue opens in `reading-mode-trial` and the change is joined there by hand. After publishing, check that repo for an open issue. `publish.py go` deletes `plan-b7`, `plan-b8` and `plan-b9` unless `takeback` was run first.
