# S6-R02-T1: Final UX and Accessibility Audit (SCRUM-96)

Sprint 6 audit of the CareerLM frontend (`site/career-buddy-site/`) against
[ui-design-standard.md](ui-design-standard.md) and basic accessibility
(keyboard use, labels, focus, announced messages, small screens). The fixes
picked for SCRUM-98 are marked **T2**; issues in another owner's area are
flagged for them, not fixed here.

Audited on branch `feature/S6-R02-T1-T2-ui-polish` from `main` @ `3c0d1f4`.

## Baseline

| Check (from `site/career-buddy-site/`) | Result |
| --- | --- |
| `npm test` (node:test + Vitest) | Vitest: 26 passed (3 files) |
| `npm run lint` | Pass |

## Findings

### Portfolio / Projects (R02, fixed in SCRUM-98)

| # | Page | Finding | Why it matters | Action |
| --- | --- | --- | --- | --- |
| P1 | `/projects` | No "Add project" action on the list or the empty state. The only way in is the Dashboard. | Demo step D2 ("Choose Add Project") can't be done from the Portfolio page; the empty state gives no next step, which the design standard asks for. | **T2** |
| P2 | `/projects/new` | After a project is created, there's no link back to the Portfolio list. | Demo step D6 needs the user to go back to the list; today they have to use the nav. | **T2** |
| P3 | `/projects`, `/projects/new` | Loading, error and success messages are plain text, not `role="status"` / `role="alert"`. | Screen reader users aren't told a project was created or failed. Profile and onboarding already use `role="alert"`. | **T2** |
| P4 | `/projects/new` | Hints ("Separate skills with commas", "Optional...") aren't tied to their inputs. | Screen readers read the field without the format hint. Fix with `aria-describedby`. | **T2** |
| P5 | Shared `Button`, `AppShell` nav links | No visible keyboard focus style; inputs use `outline-none` with only a border color change. | Keyboard users can't see where they are. | **T2** |
| P6 | `/projects` data | Edge Function returns `{ success, data, meta }` and `lib/projects.ts` reads `.data`, so the historical response-shape concern looks resolved in code. | Still needs a live create → list → refresh run on the real backend (demo Scenario D). | Live check |

### Other areas (flagged for their owners, not changed here)

| # | Page | Finding | Owner |
| --- | --- | --- | --- |
| O1 | `/resume` | The upload area is a clickable `div` and the file input is `hidden`, so keyboard-only users can't choose a file. | Nathan (R05) |
| O2 | `/signin`, `/signup` | Auth errors are plain text, not announced (`role="alert"`). | Joon (R01) |
| O3 | `/resume`, `/projects`, `/roadmap` | Pages use `max-w-3xl`/`max-w-4xl` and `py-16` instead of the standard `max-w-6xl` / `py-12`. Cosmetic. | Page owners |

## What passed

- No raw Tailwind palette colors or `dark:` variants; pages use the shared tokens.
- `AppShell` nav has `aria-label="Main navigation"` and `aria-current="page"`, and scrolls horizontally on narrow screens instead of overflowing.
- Every form field on the audited pages has a visible label.
- Profile and onboarding mark invalid fields with `aria-invalid` and announce errors with `role="alert"`.

## Still to check live

- Demo Scenario D on the real backend (create → list → refresh), with screenshots D-1 to D-3.
- Keyboard-only walk through every page and a narrow (mobile-width) browser check.

Results get added here before the PR is merged.
