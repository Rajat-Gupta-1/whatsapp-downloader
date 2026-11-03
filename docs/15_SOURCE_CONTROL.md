# Private source repository

The operator authorized a private GitHub repository on 3 November 2026:

https://github.com/Rajat-Gupta-1/whatsapp-downloader

Owner: Rajat-Gupta-1. Default branch: main. Repository visibility must remain private unless the owner explicitly approves a change. Source changes do not automatically update installed computers; distribution remains the existing installer/checksum process.

## Included and excluded files

Version the first-party source, public UI/assets, tests, installer/build sources, locked dependencies metadata, clean config/default-settings.json, documentation and development instructions.

Never commit operator config.json, WhatsApp authentication/cache/session files, client attachments, databases, credentials, signing keys, logs, test-results, node_modules, .build or dist. The ignore rules and explicit staged-file audit protect these paths; inspect git status before each commit. A private repository is not a destination for client or linked-account data.

The initial preparation reviewed planned text files for recognizable credential/private-key patterns and operational content, checked that .npmrc contains only boolean installation settings, and audited staged filenames against excluded paths. Generated installers and source snapshots remain local. Documentation contains dated test evidence rather than copied operational files.

## Working with the repository

Read AGENTS.md, TASKS.md and docs/06_CURRENT_STATE.md before changing code. Follow the existing requirement, test and packaging workflow. Use a branch for substantive changes, inspect the diff, run relevant checks and commit only reviewed files. Pushes publish source to this private repository; they do not deploy the app or upload local client files.

Git author identity is configured locally for this checkout using the owner's GitHub handle and GitHub noreply email. GitHub CLI authentication is separate from repository files; no access token is stored in this project or committed.

The source startup procedure remains in README.md. A fresh checkout needs a new local config.json from clean defaults and independent account linking. Never seed another computer with an operator's linked session.


## Setup verification — 3 November 2026

Initial import753e5ec493756267a9aa7d58b9a0a5aaba55ce28 was pushed and local/remote main matched. GitHub reported PRIVATE visibility and main as default branch. 145 files were reviewed/tracked; excluded operational paths were absent. Documentation checks passed. Follow-up documentation commits record this evidence; Git history is authoritative for later revisions. No runtime behavior changed and no release installer uploaded.
