"""Builds docs/Bug_Report.md and docs/issues/<BUG>.md (GitHub issue bodies, group template) from testcases/bugs_data.py."""
import json, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "testcases"))
from bugs_data import BUGS, OBS
REPO = "https://github.com/hcmus-phat/23120317-HW06-API-Testing"
issues = json.load(open(ROOT / "docs/github_issues.json", encoding="utf-8")) if (ROOT / "docs/github_issues.json").exists() else {}
(ROOT / "docs/issues").mkdir(parents=True, exist_ok=True)
L = ["# Bug Report - HW06 API Testing", "", "Student: Nguyễn Đức Phát - 23120317. Environment: EShop backend `ttbhanh/eshop-sut` (commit 85af3ba), Node 22, Windows 11, http://localhost:3000 (host VICTUS16). Every request carries `X-Student-Id: 23120317`.", "",
     "Group issue tracker: https://github.com/KTPM2026/HW06/issues (template `.github/ISSUE_TEMPLATE/bug_report.md`).", "",
     "## Summary", "", "| Bug | Severity | FR | SEC | Found by | Title | GitHub issue |", "|---|---|---|---|---|---|---|"]
for b in BUGS:
    L.append(f"| {b['id']} | {b['sev']} | {b['fr']} | {b['sec']} | {b['found_by']} | {b['title']} | {issues.get(b['id'], '(to file)')} |")
sev = {}
for b in BUGS: sev[b['sev']] = sev.get(b['sev'], 0) + 1
L += ["", "Severity count: " + ", ".join(f"{k} {v}" for k, v in sev.items()) + f" - total **{len(BUGS)}**.",
      "Bugs found only by the student's extension cases (AI missed): " + ", ".join(b['id'] for b in BUGS if b['found_by'].startswith('EXT')) + ".", ""]
for b in BUGS:
    img = f"../evidence/screenshots/{b['id']}.png" if b['id'] != "BUG-FR18-05" else "../evidence/screenshots/BUG-FR18-05_admin_stored_xss.png"
    L += [f"## {b['id']} - {b['title']}", "",
          f"- **Severity:** {b['sev']} | **Requirement:** {b['fr']} | **Security req.:** {b['sec']} | **Found by:** {b['found_by']}",
          f"- **Endpoint:** `{b['endpoint']}`", f"- **Test cases:** {b['tcs']}",
          f"- **Steps:** `{b['steps']}`", f"- **Expected:** {b['expected']}", f"- **Actual:** {b['actual']}",
          f"- **Root cause (white-box confirmation):** {b['cause']}",
          f"- **Related team issue:** {b['related'] or '-'} | **GitHub issue:** {issues.get(b['id'], '(to file)')}", "", f"![{b['id']}]({img})", ""]
    shot = f"{REPO}/blob/main/evidence/screenshots/" + (f"{b['id']}.png" if b['id'] != "BUG-FR18-05" else "BUG-FR18-05_admin_stored_xss.png")
    raw = shot.replace("/blob/", "/raw/")
    body = f"""## Mô tả lỗi
{b['title']}.

- **Severity:** {b['sev']}
- **Requirement:** {b['fr']} | **Security:** {b['sec']}
- **Endpoint:** `{b['endpoint']}`
- **Related test cases:** {b['tcs']} (found by: {b['found_by']})
- **Root cause (code):** {b['cause']}
{('- **Related issue:** ' + b['related']) if b['related'] else ''}

## Môi trường
- SUT: `ttbhanh/eshop-sut` commit 85af3ba, backend `node server.js` (Express 5, SQLite), http://localhost:3000
- Client: Postman collection / Newman 6.2.3, Windows 11, host VICTUS16
- Header on every request: `X-Student-Id: 23120317`

## Steps to reproduce
1. Start the backend (fresh DB) and log in to obtain tokens (`admin@eshop.com` / `test@eshop.com`).
2. {b['steps']}
3. Observe the status code and body (and read the order/product back where relevant).

## Actual result
{b['actual']}

## Expected result
{b['expected']}

## Evidence
![{b['id']}]({raw})

Newman test cases: {b['tcs']} - collection `postman/HW06_23120317.postman_collection.json` in {REPO}

---
Reported by Nguyễn Đức Phát - 23120317 (HW06, {b['id']})
"""
    (ROOT / f"docs/issues/{b['id']}.md").write_text(body, encoding="utf-8")
L += ["## GitHub Issues page", "", "All 16 issues: https://github.com/KTPM2026/HW06/issues?q=is%3Aissue+author%3Ahcmus-phat — page screenshots in `evidence/issues/<BUG>_issue.png`.", "", "![issue list](../evidence/issues/_issue_list.png)", "", "## Observations (not filed)", ""] + [f"- **{o[0]}**: {o[1]}" for o in OBS]
(ROOT / "docs/Bug_Report.md").write_text("\n".join(L) + "\n", encoding="utf-8")
print("ok", len(BUGS))
