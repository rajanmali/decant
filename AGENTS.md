# Agent Rules — Decant

## Git workflow

- **Never** commit or push directly to `main` or `dev`. Never force push.
- Branch off `dev`: `<prefix>/<short-description>-issue-<n>`, for example `feature/search-page-issue-9`.
- Prefixes: `feature/` `fix/` `chore/` `docs/` `refactor/` `test/` `style/` `perf/`.
- Flow: working branch → PR into `dev` → PR from `dev` into `main`.
- Into `dev`: `gh pr merge <n> --squash --delete-branch`.
- `dev` into `main`: `gh pr merge <n> --merge`. **Never `--squash`, never `--delete-branch`.** `dev` is permanent, and squashing makes the branches diverge.
- Hotfixes branch off `main` as `hotfix/...` and merge into **both** `main` and `dev`, by separate PRs.

The only direct commit ever made was the empty repository setup.

## Who may merge

| PR | Merge |
|---|---|
| Into `dev`, nothing under `api/` | Agent merges once checks are green and the test plan is ticked |
| Into `dev`, touches `api/` | **Wait for Rajan's review and go-ahead** |
| Into `main` | **Only when Rajan approves** |
| Anything red | Never |

## Releases

One `dev` → `main` PR when a phase's milestone is complete. After merging, tag it: `gh release create v0.<phase>.0 --target main`.

## Commits

- Atomic: one logical change per commit. Never `wip`, `misc` or `update files`.
- Conventional format: `type(scope): description`, for example `feat(api): add perfume search`.
- Never commit a broken state (type, lint or test errors).
- End with `Co-Authored-By: <model name> <noreply@anthropic.com>`.

## Pull requests

- One PR per issue.
- Title in conventional commit format.
- Body follows `.github/pull_request_template.md`: Summary, How it works (for `api/`), Test plan, `Closes #<n>`.
- Add a type label (plus `python` for `api/`) and assign `rajanmali`.
- Watch checks with `gh pr checks <n> --watch`.

## PR lifecycle (every PR)

1. Run each item in the test plan: start the app, exercise the change, look at the output.
2. Tick an item only after it has passed.
3. If one fails, comment on the PR with what failed and stop. Do not merge.
4. Merge according to "Who may merge".
5. Close the issue by hand (`gh issue close <n>`); `Closes #<n>` only auto-closes on merges into the default branch, so check it.
6. The task is done when the PR is merged and the issue is closed.

## Security

Read [`SECURITY.md`](./SECURITY.md) before touching API routes, sign-in, input handling or sessions.
