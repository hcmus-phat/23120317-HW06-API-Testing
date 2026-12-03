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
| **A — all passing** | [`56f07aa`](https://github.com/hcmus-phat/23120317-HW06-API-Testing/commit/56f07aa) | first push: CI with the full known-bug list | ✅ success — regression run 249 requests / **344 assertions / 0 failed**; data-driven 10 iterations / 48 assertions / 0 failed | https://github.com/hcmus-phat/23120317-HW06-API-Testing/actions/runs/47028970242 |
| **B — one test case failing** | [`9220a87`](https://github.com/hcmus-phat/23120317-HW06-API-Testing/commit/9220a87) | removed `FR10-AI-31 BUG-FR10-02` from `ci/known_bugs.txt` (pretend the canceled→delivered bug was fixed) | ❌ failure — **exactly 1 test case fails: FR10-AI-31** (2 assertions: `status 400`, `read-back … is "canceled"`), 348 assertions total; data-driven still 0 failed | https://github.com/hcmus-phat/23120317-HW06-API-Testing/actions/runs/47029060962 |
| C — restored | [`a9d8b88`](https://github.com/hcmus-phat/23120317-HW06-API-Testing/commit/a9d8b88) | line restored (bug is still open, issue [#30](https://github.com/KTPM2026/HW06/issues/30)) | ✅ success | https://github.com/hcmus-phat/23120317-HW06-API-Testing/actions/runs/47029342312 |

Run B proves the pipeline really detects a regression: the SUT still accepts `canceled → delivered`, so as soon as the case is no longer skipped the job turns red.

### Screenshots

Run A (summary page) and the Newman section of its log:

![run A](../evidence/ci/run_A_pass.png)
![run A newman](../evidence/ci/run_A_newman_summary.png)

Run B (failed step) and the Newman section of its log:

![run B](../evidence/ci/run_B_fail_log.png)
![run B newman](../evidence/ci/run_B_newman_summary.png)

Full raw logs: `evidence/ci/run_A_full.log`, `evidence/ci/run_B_full.log`. HTML/JUnit reports: artifact `newman-reports` of each run.
(GitHub shows step logs only to signed-in users, hence the log excerpts are rendered from `gh run view --log`.)
