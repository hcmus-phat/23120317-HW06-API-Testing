"""Builds testcases/FRxx_testcases.md and testcases/23120317_HW06_TestCases.xlsx from
ai-generation/*/step4_output.md (AI raw), audit_data.py (human audit), executable_cases.json and the Newman JSON export.
Run: python testcases/build_testcases.py reports/local/newman_full.json"""
import json, re, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "testcases"))
from audit_data import AUDIT, EXT  # noqa: E402
from bugs_data import BUGS, OBS  # noqa: E402

TITLES = {"FR05": "FR-05 Product listing & search - GET /api/products?search= (Pool A)",
          "FR10": "FR-10 Order state machine - PUT /api/orders/:id/cancel + transitions (Pool B)",
          "FR18": "FR-18 Order management (admin) - GET /api/admin/orders, PUT /api/admin/orders/:id/status (Pool C)"}


def parse_ai(api):
    rows = {}
    for line in (ROOT / f"ai-generation/{api}/step4_output.md").read_text(encoding="utf-8").splitlines():
        if line.startswith(f"| {api}-AI-"):
            c = [x.strip() for x in line.strip().strip("|").split("|")]
            rows[c[0]] = dict(title=c[1], technique=c[2], pre=c[3], request=c[4], status=c[5], expected=c[6], ref=c[7])
    return rows


def results(newman_json):
    run = json.load(open(newman_json, encoding="utf-8"))["run"]
    res = {}
    for ex in run["executions"]:
        tc = ex["item"]["name"].split(" ")[0]
        a = ex.get("assertions") or []
        res[tc] = {"n": len(a), "failed": [x["assertion"] for x in a if x.get("error")]}
    return res, run["stats"]


def clean(s): return re.sub(r"<br>", " / ", s).replace("`", "")


def main(newman_json):
    exe = {c["id"]: c for c in json.load(open(ROOT / "testcases/executable_cases.json", encoding="utf-8"))}
    res, stats = results(newman_json)
    wb = Workbook(); ws0 = wb.active; ws0.title = "Summary"
    hdr_fill = PatternFill("solid", fgColor="1F4E78"); thin = Side(style="thin", color="BBBBBB")
    fills = {"VALID": "E2F0D9", "INVALID": "F8CBAD", "INCOMPLETE": "FFF2CC", "PASS": "C6EFCE", "FAIL": "FFC7CE", "NOT RUN": "EDEDED"}
    summary = []
    for api in ["FR05", "FR10", "FR18"]:
        ai = parse_ai(api); audit = {a[0]: a for a in AUDIT[api]}
        lines = [f"# {TITLES[api]}", "", "Student: Nguyễn Đức Phát - 23120317. Oracle = SRS/API spec (not observed behaviour).",
                 "Verdicts: **VALID** (correct as generated), **INVALID** (wrong oracle / out of scope / destructive), **INCOMPLETE** (right idea, needed correction).",
                 "Action: kept / fixed / dropped / merged (same request and oracle executed under another ID).", "",
                 "## 1. AI-generated cases - audit", "",
                 "| ID | Title (AI) | Technique | Verdict | Action | Reasoning | Correction | Result |", "|---|---|---|---|---|---|---|---|"]
        ws = wb.create_sheet(api)
        cols = ["ID", "Origin", "Title", "Technique", "Preconditions", "Request", "Expected status", "Expected result / assertions",
                "Requirement", "Audit verdict", "Action", "Reasoning", "Correction", "Executed as", "Result", "Failed assertions", "Bug"]
        ws.append(cols)
        cnt = dict(gen=0, VALID=0, INVALID=0, INCOMPLETE=0, ext=0, exe=0, pas=0, fail=0)

        def result_of(tc_ids):
            rs = [res[t] for t in tc_ids if t in res]
            if not rs: return "NOT RUN", ""
            failed = [f for r in rs for f in r["failed"]]
            return ("FAIL" if failed else "PASS"), "; ".join(failed)

        for tid, a in ai.items():
            cnt["gen"] += 1
            v = audit[tid]; cnt[v[1]] += 1
            run_ids = [k for k in exe if k == tid or (k.startswith(tid) and len(k) == len(tid) + 1)]
            if v[2] == "merged":
                m = re.findall(r"(FR\d\d-AI-\d+b?)", v[3]); run_ids = []; executed_as = ", ".join(m) or "-"
                r, fl = "MERGED", ""
            else:
                executed_as = ", ".join(run_ids) or "-"
                r, fl = result_of(run_ids) if run_ids else ("NOT RUN", "")
            bug = ", ".join(sorted({exe[k]["bug"] for k in run_ids if exe[k]["bug"]}))
            lines.append(f"| {tid} | {clean(a['title'])} | {a['technique']} | **{v[1]}** | {v[2]} | {v[3]} | {v[4] or '-'} | {r if r != 'MERGED' else 'merged -> ' + executed_as}{(' ('+bug+')') if bug else ''} |")
            ws.append([tid, "AI", a["title"], a["technique"], clean(a["pre"]), clean(a["request"]), a["status"], clean(a["expected"]), a["ref"],
                       v[1], v[2], v[3], v[4], executed_as, r, fl, bug])
        lines += ["", "## 2. Student extensions (cases the AI missed)", "",
                  "| ID | Title | Technique | Input | Expected | Why the AI missed it | Result |", "|---|---|---|---|---|---|---|"]
        for e in EXT[api]:
            cnt["ext"] += 1
            r, fl = result_of([e[0]]) if e[0] in exe else ("MANUAL - FAIL", "script executed in admin browser")
            bug = exe[e[0]]["bug"] if e[0] in exe else "BUG-FR18-05"
            lines.append(f"| {e[0]} | {e[1]} | {e[2]} | `{e[3]}` | {e[4]} | {e[5]} | {r} ({bug}) |")
            ws.append([e[0], "Student", e[1], e[2], "", e[3], "", e[4], "", "-", "added", e[5], "", e[0], r, fl, bug])
        # execution stats per API
        ids = [k for k in exe if k.startswith(api) and "FIX" not in k]
        for k in ids:
            if k in res:
                cnt["exe"] += 1; cnt["pas" if not res[k]["failed"] else "fail"] += 1
        if api == "FR18": cnt["exe"] += 1; cnt["fail"] += 1  # manual UI test FR18-EXT-01
        summary.append((api, cnt))
        lines += ["", "## 3. Execution summary", "",
                  f"- AI generated: **{cnt['gen']}** (VALID {cnt['VALID']}, INVALID {cnt['INVALID']}, INCOMPLETE {cnt['INCOMPLETE']})",
                  f"- Student extensions: **{cnt['ext']}**",
                  f"- Executed: **{cnt['exe']}** - passed **{cnt['pas']}**, failed **{cnt['fail']}** (failures = bugs, see docs/Bug_Report.md)", ""]
        (ROOT / f"testcases/{api}_testcases.md").write_text("\n".join(lines), encoding="utf-8")
        # sheet formatting
        for c in range(1, len(cols) + 1):
            cell = ws.cell(1, c); cell.font = Font(bold=True, color="FFFFFF"); cell.fill = hdr_fill
            ws.column_dimensions[get_column_letter(c)].width = [13, 8, 38, 11, 30, 40, 10, 45, 16, 11, 9, 45, 35, 16, 9, 35, 14][c - 1]
        for row in ws.iter_rows(min_row=2):
            for cell in row:
                cell.alignment = Alignment(wrap_text=True, vertical="top"); cell.border = Border(top=thin, bottom=thin, left=thin, right=thin)
            for idx in (10, 15):
                v = str(row[idx - 1].value).split(" ")[0]
                if v in fills: row[idx - 1].fill = PatternFill("solid", fgColor=fills[v])
        ws.freeze_panes = "B2"; ws.auto_filter.ref = ws.dimensions
    # Bugs sheet
    wsb = wb.create_sheet("Bugs")
    bcols = ["Bug ID", "Severity", "FR", "SEC", "Found by", "Title", "Endpoint", "Test cases", "Steps", "Expected", "Actual", "Root cause (code)", "Related team issue", "GitHub issue"]
    wsb.append(bcols)
    issues = {}
    p = ROOT / "docs/github_issues.json"
    if p.exists(): issues = json.load(open(p, encoding="utf-8"))
    for b in BUGS:
        wsb.append([b["id"], b["sev"], b["fr"], b["sec"], b["found_by"], b["title"], b["endpoint"], b["tcs"], b["steps"], b["expected"], b["actual"], b["cause"], b["related"], issues.get(b["id"], "")])
    for c in range(1, len(bcols) + 1):
        wsb.cell(1, c).font = Font(bold=True, color="FFFFFF"); wsb.cell(1, c).fill = hdr_fill
        wsb.column_dimensions[get_column_letter(c)].width = [13, 9, 12, 14, 10, 45, 25, 25, 45, 30, 45, 40, 12, 40][c - 1]
    for row in wsb.iter_rows(min_row=2):
        for cell in row: cell.alignment = Alignment(wrap_text=True, vertical="top")
    # Summary sheet
    ws0.append(["HW06 - API Testing - Nguyễn Đức Phát - 23120317"]); ws0["A1"].font = Font(bold=True, size=14)
    ws0.append(["SUT: EShop (ttbhanh/eshop-sut) at http://localhost:3000 - Newman 6.2.3 - header X-Student-Id: 23120317"])
    ws0.append([])
    ws0.append(["API", "Feature", "AI generated", "VALID", "INVALID", "INCOMPLETE", "Student added", "Executed", "Passed", "Failed"])
    for c in range(1, 11): ws0.cell(4, c).font = Font(bold=True, color="FFFFFF"); ws0.cell(4, c).fill = hdr_fill
    tot = [0] * 8
    for api, c in summary:
        vals = [c["gen"], c["VALID"], c["INVALID"], c["INCOMPLETE"], c["ext"], c["exe"], c["pas"], c["fail"]]
        tot = [a + b for a, b in zip(tot, vals)]
        ws0.append([api, TITLES[api]] + vals)
    ws0.append(["TOTAL", "3 APIs"] + tot)
    for c in range(1, 11): ws0.cell(ws0.max_row, c).font = Font(bold=True)
    ws0.append([]); ws0.append(["Bugs found", len(BUGS), "(%d GitHub issues; observations not filed: %d)" % (len(BUGS), len(OBS))])
    ws0.append(["Newman requests", stats["requests"]["total"], "assertions", stats["assertions"]["total"], "failed assertions", stats["assertions"]["failed"]])
    ws0.column_dimensions["B"].width = 70
    for col in "ACDEFGHIJ": ws0.column_dimensions[col].width = 12
    out = ROOT / "testcases/23120317_HW06_TestCases.xlsx"; wb.save(out)
    json.dump({a: c for a, c in summary}, open(ROOT / "testcases/summary.json", "w"), indent=1)
    print("written", out); [print(a, c) for a, c in summary]; print("TOTAL", tot)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else str(ROOT / "reports/local/newman_full.json"))
