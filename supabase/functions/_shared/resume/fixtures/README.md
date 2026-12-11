# Resume test fixtures

All content is fictional. Never add a real resume here; the repo is public.

| File                    | What it represents                 | Expected result                      |
| ----------------------- | ---------------------------------- | ------------------------------------ |
| `sample_resume.pdf`     | Standard one-column resume         | Text and skills extracted            |
| `sample_resume.docx`    | Same resume as a Word file         | Text and skills extracted            |
| `sample_resume.txt`     | Unsupported file type              | 400 `VALIDATION_ERROR`               |
| `two_column_resume.pdf` | Two-column layout (skills sidebar) | Text and skills extracted            |
| `long_resume.pdf`       | Four-page resume                   | Text extracted, under the 5 MB limit |
| `no_skills_resume.docx` | Real text with no known skills     | 200 with an empty skill list         |
| `scanned_resume.pdf`    | Image-only page with no text layer | 422 `NO_TEXT_FOUND`                  |

Corrupt, empty, and renamed files are built inside `resume/handler_test.ts`
instead of being stored here.

## C40CS-54 — Additional edge-case fixtures

| Fixture                         | Scenario                            | Verified outcome                                    |
| ------------------------------- | ----------------------------------- | --------------------------------------------------- |
| `password_protected_resume.pdf` | Password-protected PDF              | 422 — UNSUPPORTED_FILE_TYPE                         |
| `many_pages_resume.pdf`         | 500-page PDF                        | 200 — first and last page text and skills extracted |
| `non_english_resume.pdf`        | Spanish PDF                         | 200 — accented characters and skills preserved      |
| `non_english_resume.docx`       | Spanish DOCX                        | 200 — accented characters and skills preserved      |
| `embedded_object_resume.docx`   | Embedded image                      | 200 — surrounding text and skills extracted         |
| `macro_resume.docx`             | Inert macro-related package content | 200 — resume text and skills extracted              |

Additional programmatically generated test cases:

- Unsupported DOCM extension: 400 VALIDATION_ERROR.
- Zero-byte PDF: 422 UNSUPPORTED_FILE_TYPE.
- Zero-byte DOCX: 422 UNSUPPORTED_FILE_TYPE.

All nine additional automated tests passed.

### Database isolation

Verified against local Supabase PostgreSQL using two synthetic authenticated
identities:

- Cross-user SELECT, INSERT, UPDATE and DELETE operations prevented.
- Anonymous SELECT and INSERT operations prevented.
- Authorized users can retrieve and update their own resume skills.
- RLS activation confirmed.
- Synthetic resume records removed after testing.

### Manual exploratory testing

Eight upload scenarios were tested on the deployed website. All produced the
expected acceptance or rejection outcomes.

### Limitations

- Original resume files are not permanently stored by the current
  implementation. No storage buckets were present in the local database.
- Macro-related fixtures contain inert placeholders, not executable VBA
  projects.
- Embedded-media testing does not cover genuine OLE objects.
- Deployed rejection-message clarity requires separate confirmation.
- Final CI verification is pending the consolidated Sprint 6 pull request.
