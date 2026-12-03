"""Converts docs/*.md to PDF via python-markdown + headless Chrome (Playwright). Run: python scripts/md2pdf.py"""
import re
from pathlib import Path
import markdown
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
CSS = """body{font:11px 'Segoe UI',Arial,sans-serif;margin:24px;color:#111} table{border-collapse:collapse;width:100%;margin:6px 0}
td,th{border:1px solid #bbb;padding:3px 5px;vertical-align:top;word-break:break-word} th{background:#1F4E78;color:#fff}
code,pre{font:10px Consolas,monospace;background:#f3f3f3} pre{padding:6px;white-space:pre-wrap} img{max-width:100%;border:1px solid #ccc}
h1{font-size:20px;border-bottom:2px solid #1F4E78} h2{font-size:15px;color:#1F4E78;margin-top:18px} h3{font-size:13px}"""
files = ["docs/HW06_Report.md", "docs/AI_Audit_Report.md", "docs/Bug_Report.md", "docs/CICD_Report.md", "README.md"]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page()
    for f in files:
        src = ROOT / f
        html = markdown.markdown(src.read_text(encoding="utf-8"), extensions=["tables", "fenced_code"])
        tmp = src.with_suffix(".tmp.html")
        tmp.write_text(f"<!doctype html><meta charset=utf-8><style>{CSS}</style>{html}", encoding="utf-8")
        pg.goto(tmp.resolve().as_uri()); pg.wait_for_timeout(300)
        out = src.with_suffix(".pdf") if f.startswith("docs") else ROOT / "docs/README.pdf"
        pg.pdf(path=str(out), format="A4", landscape=("Bug" in f or "HW06" in f), margin={"top": "10mm", "bottom": "10mm", "left": "8mm", "right": "8mm"}, print_background=True)
        tmp.unlink(); print("pdf", out)
    b.close()
