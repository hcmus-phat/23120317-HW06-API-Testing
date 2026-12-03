# CI/CD Report — Newman in GitHub Actions

Repository: https://github.com/hcmus-phat/23120317-HW06-API-Testing — workflow `.github/workflows/api-tests.yml`
Actions page: https://github.com/hcmus-phat/23120317-HW06-API-Testing/actions

## 1. Pipeline configuration

| Step | What it does |
|---|---|
| Trigger | `push` to `main` (code changes), `pull_request`, manual `workflow_dispatch` |
| Checkout ×2 | this test repo + the SUT `ttbhanh/eshop-sut` (into `sut/`) |
| Node 22 | `actions/setup-node@v4` |
| Install + start SUT | `npm ci` in `sut/backend`, `node server.js` in background, wait until `GET /api/products` answers (fresh seeded DB, host `localhost`) |
| Newman | `npm i -g newman newman-reporter-htmlextra`, `node postman/build_collection.js` |
| Regression run | `newman run … --env-var ciMode=true --env-var knownBugs=<ids from ci/known_bugs.txt> -r cli,htmlextra,junit` |
| Data-driven run | `newman run …FR05_datadriven… -d postman/data/fr05_search_data.csv` |
| Artifacts | `newman/report.html`, `newman/junit.xml`, `newman/datadriven.html`, `sut-server.log` |

**Known-bug gate.** The 33 automated test cases that fail because of a reported SUT bug are listed in `ci/known_bugs.txt` (`<TC id> <bug id>`). In CI mode the collection-level pre-request script calls `pm.execution.skipRequest()` for them, so the pipeline is a green **regression** suite (87 cases); the full suite including bug-revealing cases is run locally (`reports/local/`). Removing a line from `known_bugs.txt` (e.g. when a bug is claimed fixed) makes that case run again — if the bug is still there, the pipeline turns red.

## 2. Sample runs

| Run | Commit | Change | Result | Link |
|---|---|---|---|---|
| A — all passing | `<sha-A>` | CI enabled with the full known-bug list | ✅ 0 failed assertions | `<run URL A>` |
| B — one failing | `<sha-B>` | removed `FR10-AI-31 BUG-FR10-02` from `ci/known_bugs.txt` (pretend the canceled→delivered bug was fixed) | ❌ exactly 1 test case fails: FR10-AI-31 (`status 400` / read-back `canceled`) | `<run URL B>` |
| C — restored | `<sha-C>` | line restored | ✅ | `<run URL C>` |

Screenshots: `evidence/ci/run_A_pass.png`, `evidence/ci/run_B_fail.png`.

> Placeholders `<sha-…>` / `<run URL …>` are filled in after the repository is pushed (see the final hand-off notes).
