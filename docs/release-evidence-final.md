# Final Release Evidence (C40CS-57, C40CS-59, C40CS-63)

Engineering evidence for the final release. Fill in every `TBD` from the
release run; link each item to its Jira ticket. Modeled on
`docs/e2e-validation-sprint3.md`.

## Release identity

|                       |                                                   |
| --------------------- | ------------------------------------------------- |
| Date                  | TBD                                               |
| Release commit        | `main` @ `TBD` (full SHA)                         |
| Deployed frontend     | TBD (Cloudflare Workers URL)                      |
| Supabase project ref  | `TBD`                                             |
| Allowed CORS origin   | TBD (`ALLOWED_ORIGIN`, normally the frontend URL) |
| Recorded by           | TBD                                               |

## CI/CD runs for the release commit

| Workflow              | Run link | Result |
| --------------------- | -------- | ------ |
| `frontend-ci`         | TBD      | TBD    |
| `api-ci`              | TBD      | TBD    |
| `migrations-check`    | TBD      | TBD    |
| `dependency-security` | TBD      | TBD    |
| `deploy-functions`    | TBD      | TBD    |
| `frontend-cd`         | TBD      | TBD    |

`deploy-functions` and `frontend-cd` job summaries should show the commit SHA,
the Edge Function health checks, and the frontend smoke check (URL + HTTP 200).

## Branch protection and merge-block proof (C40CS-72, C40CS-73)

| Item                                               | Evidence (link / screenshot) | Result |
| -------------------------------------------------- | ---------------------------- | ------ |
| `main` protection rules (required checks, reviews) | TBD                          | TBD    |
| Deliberately failing PR (which check failed)       | TBD                          | TBD    |
| Merge button blocked on that PR                    | TBD                          | TBD    |
| Failing PR closed without merging                  | TBD                          | TBD    |

## Playwright E2E (C40CS-42)

| Item                     | Link | Result |
| ------------------------ | ---- | ------ |
| Playwright run           | [PR #3 Frontend CI](https://github.com/P4TOO/CPSC-491-AI-Career-Buddy/actions/runs/48243028548) | Passed. The E2E and artifact upload steps both succeeded. |
| Trace / report artifact  | [playwright-traces](https://github.com/P4TOO/CPSC-491-AI-Career-Buddy/actions/runs/48243028548/artifacts/16255936904) | Downloaded and verified the HTML report and six `trace.zip` files. |
| Tests passed / total     | [Frontend job](https://github.com/P4TOO/CPSC-491-AI-Career-Buddy/actions/runs/48243028548/job/148094538968) | 6/6 Playwright tests passed. |

## Deployed Edge Function CORS (C40CS-78)

Verified `OPTIONS` preflights on 2026-12-10 with the release smoke script. The allowed origin was `https://career-buddy-site.careerlm.workers.dev`. The unlisted origin was `https://evil.example`.

| Edge Function | Allowed origin | Unlisted origin |
| ------------- | -------------- | --------------- |
| `resume` | HTTP 200, `Access-Control-Allow-Origin` matched, `Vary` included `Origin` | HTTP 403, no `Access-Control-Allow-Origin` |
| `jobs` | HTTP 200, `Access-Control-Allow-Origin` matched, `Vary` included `Origin` | HTTP 403, no `Access-Control-Allow-Origin` |
| `profile` | HTTP 200, `Access-Control-Allow-Origin` matched, `Vary` included `Origin` | HTTP 403, no `Access-Control-Allow-Origin` |
| `projects` | HTTP 200, `Access-Control-Allow-Origin` matched, `Vary` included `Origin` | HTTP 403, no `Access-Control-Allow-Origin` |

## Smoke verification (C40CS-57, C40CS-63)

Command:

```bash
FRONTEND_URL=<deployed url> SUPABASE_PROJECT_REF=<ref> scripts/verify-release.sh
```

Covers frontend `/`, `/signin`, `/signup`; `/health` on `resume`, `jobs`,
`profile`, `projects`; CORS preflight for the allowed origin (200, matching
`Access-Control-Allow-Origin`, `Vary: Origin`) and for `https://evil.example`
(403, no `Access-Control-Allow-Origin`); and an invalid job id returning 4xx.

Output (paste verbatim):

```text
TBD
```

## Jobs and Auth regression checklist (C40CS-59)

| #   | Check                                                         | Result | Notes |
| --- | ------------------------------------------------------------- | ------ | ----- |
| 1   | Sign up with a fresh account                                  | TBD    |       |
| 2   | Sign in / sign out                                            | TBD    |       |
| 3   | Signed-out users redirected from protected pages (C40CS-67)   | TBD    |       |
| 4   | Signed-out API calls return 401 (profile, projects, resume)   | TBD    |       |
| 5   | `/jobs` lists seeded jobs (C40CS-65)                          | TBD    |       |
| 6   | Job detail shows matched and missing skills when signed in    | TBD    |       |
| 7   | Jobs list signed out shows `matching.status: signed_out`      | TBD    |       |
| 8   | Unknown / non-UUID job id returns 4xx, not 500 (C40CS-66)     | TBD    |       |
| 9   | Job with no profile shows a prompt instead of an error        | TBD    |       |

## Known defects and residual risks

| Item                                     | Impact | Status / mitigation | Ticket |
| ---------------------------------------- | ------ | ------------------- | ------ |
| No rate limiting on Edge Functions       | TBD    | TBD                 | TBD    |
| Fallback / rollback rehearsal status     | TBD    | TBD                 | TBD    |
| TBD                                      | TBD    | TBD                 | TBD    |

## Sign-off

- [ ] All CI/CD runs green for the release commit
- [ ] Smoke script exits 0 against production
- [ ] Regression checklist passed or failures ticketed
- [ ] Residual risks reviewed
