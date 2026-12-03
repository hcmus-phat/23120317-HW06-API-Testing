"""Screenshots of the two sample GitHub Actions runs (public pages). Run: python scripts/capture_ci.py <runA_id> <runB_id>"""
import sys
from playwright.sync_api import sync_playwright
R = "https://github.com/hcmus-phat/23120317-HW06-API-Testing/actions/runs/"
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome"); pg = b.new_page(viewport={"width": 1400, "height": 1000})
    for name, rid in (("run_A_pass", sys.argv[1]), ("run_B_fail", sys.argv[2])):
        pg.goto(R + rid); pg.wait_for_timeout(2500)
        pg.screenshot(path=f"evidence/ci/{name}.png")
        jobs = pg.locator("a[href*='/job/']").first
        if jobs.count():
            jobs.click(); pg.wait_for_timeout(3500)
            step = pg.locator("check-step[data-name^='Run Newman'] summary").first
            if step.count(): step.click(force=True); pg.wait_for_timeout(3500)
            tbl = pg.get_by_text("assertions", exact=False).last
            if tbl.count(): tbl.scroll_into_view_if_needed(); pg.mouse.wheel(0, 250); pg.wait_for_timeout(800)
            pg.screenshot(path=f"evidence/ci/{name}_log.png", full_page=False)
        print("saved", name)
    b.close()
