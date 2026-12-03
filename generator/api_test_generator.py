#!/usr/bin/env python3
"""
AI-driven API test generator for the EShop SUT (HW06 - Agent Skill, G9.5 Create).

Pipeline (see generator/DESIGN.md for the diagram):
  1. PARSE     api_specification.md (+ SRS)  -> list[Endpoint]
  2. MODEL     classify each input (string/email/number/id/enum/token) and attach
               SRS rules (FR-xx, SEC-xx, state machine)
  3. TECHNIQUES apply rule-based generators:
               EP/BVA per parameter type, state-transition table (FR-10),
               security catalogue (SEC-02..SEC-06), schema checks
  4. LLM STEP  (optional, --llm) send the model + draft cases to an LLM in
               *separate step prompts* (analysis -> partitions -> state/security ->
               consolidate) to add cases the rules cannot know
  5. AUDIT HOOK every case starts with verdict = "UNREVIEWED"; a human must label
               VALID / INVALID / INCOMPLETE before the case is exported to Postman
  6. EXPORT    Markdown table, JSON, and Postman-ready `*.cases.js` skeleton

Usage:
  python generator/api_test_generator.py --spec ai-generation/input/api_specification.md \
         --endpoint "GET /api/products" --out generator/out
  python generator/api_test_generator.py --spec ... --list          # show parsed endpoints
  python generator/api_test_generator.py --spec ... --endpoint ... --llm   # needs ANTHROPIC_API_KEY
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import dataclass, field, asdict
from pathlib import Path

# --------------------------------------------------------------------------- model


@dataclass
class Param:
    name: str
    where: str            # path | query | body | header
    kind: str             # id | string | email | password | money | int | enum | token | text
    example: object = None
    enum: list = field(default_factory=list)


@dataclass
class Endpoint:
    method: str
    path: str
    title: str
    section: str
    auth: str = "none"    # none | user | admin
    params: list = field(default_factory=list)


@dataclass
class TestCase:
    id: str
    title: str
    technique: str
    endpoint: str
    request: dict
    expected_status: str
    assertions: str
    req_ref: str
    verdict: str = "UNREVIEWED"


# --------------------------------------------------------------------------- 1. PARSE

ENDPOINT_RE = re.compile(r"`(GET|POST|PUT|DELETE|PATCH)\s+(/api/[^`\s]+)`")
STATES = ["pending", "confirmed", "shipping", "delivered", "canceled"]
VALID_TRANSITIONS = {("pending", "confirmed"), ("pending", "canceled"), ("confirmed", "shipping"),
                     ("confirmed", "canceled"), ("shipping", "delivered")}


def classify(name: str, value) -> str:
    n = name.lower()
    if n == "id" or n.endswith("_id"):
        return "id"
    if "email" in n:
        return "email"
    if "password" in n:
        return "password"
    if n in ("price", "total_amount", "discount_value", "min_order_amount"):
        return "money"
    if n == "status":
        return "enum"
    if n == "search":
        return "text"
    if isinstance(value, int):
        return "int"
    return "string"


def parse_spec(text: str) -> list[Endpoint]:
    endpoints: list[Endpoint] = []
    section = ""
    auth_scope = "none"
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if line.startswith("## "):
            section = line[3:].strip()
            auth_scope = "admin" if "Admin" in section else "none"
        if "Authorization: Bearer" in line and auth_scope == "none":
            auth_scope = "user"
        for m in ENDPOINT_RE.finditer(line):
            method, path = m.group(1), m.group(2)
            title = re.sub(r"[*`]", "", line.split(":")[0]).strip("- ").strip()
            # FR-12: every /api/admin/* and every data-changing call on products/categories/coupons is admin-only
            admin = "/admin/" in path or auth_scope == "admin" or (
                method in ("POST", "PUT", "DELETE") and re.match(r"/api/(products|categories|coupons)", path))
            nxt = "\n".join(lines[i:i + 3])          # the endpoint line + 2 following lines
            auth = "admin" if admin else ("user" if "Authorization: Bearer" in nxt else auth_scope)
            ep = Endpoint(method, path, title, section, auth=auth)
            for seg in path.split("/"):
                if seg.startswith(":"):
                    ep.params.append(Param(seg[1:], "path", "id", 1))
            q = re.search(r"\?(\w+)=", nxt)
            if q:
                ep.params.append(Param(q.group(1), "query", classify(q.group(1), ""), "keyword"))
            # body: an inline `{...}` near the endpoint, else the next ```json block within 14 lines
            window = "\n".join(lines[i:i + 14])
            js = re.search(r"`(\{[^`]*\})`", nxt) or re.search(r"```json\s*(\{.*?\})\s*```", window, re.S)
            if js and method in ("POST", "PUT"):
                try:
                    body = json.loads(js.group(1))
                    for k, v in body.items():
                        p = Param(k, "body", classify(k, v), v)
                        if p.kind == "enum":
                            p.enum = STATES
                        ep.params.append(p)
                except json.JSONDecodeError:
                    pass
            endpoints.append(ep)
    return endpoints


# --------------------------------------------------------------------------- 3. TECHNIQUES

PARTITIONS = {
    "id":       [("valid existing id", "{{id}}", "200"), ("non-existent id", 999999, "404"),
                 ("zero", 0, "404"), ("negative", -1, "400/404"), ("non-numeric", "abc", "400/404"),
                 ("decimal", "1.5", "400/404")],
    "text":     [("absent", None, "200 all"), ("empty", "", "200 all"), ("exact match", "{{known}}", "200 >=1"),
                 ("partial, other case", "{{known_lower_part}}", "200 >=1"), ("no match", "zzz_no_match", "200 []"),
                 ("1 char", "a", "200"), ("very long 5000", "a" * 50 + "...", "200 []"),
                 ("LIKE wildcard %", "%", "200 literal"), ("unicode", "Điện", "200")],
    "email":    [("valid", "a@b.com", "2xx"), ("no @", "ab.com", "400"), ("empty", "", "400")],
    "password": [("strong", "Abcdef1!", "2xx"), ("7 chars", "Abcde1!", "400"), ("no upper", "abcdef1!", "400")],
    "money":    [("positive", 1000, "2xx"), ("zero", 0, "400"), ("negative", -1, "400"), ("string", "abc", "400")],
    "enum":     [("each allowed value", "{{each}}", "per state table"), ("unknown value", "foo", "400"),
                 ("wrong case", "CONFIRMED", "400"), ("empty", "", "400"), ("missing", None, "400"),
                 ("wrong type", ["confirmed"], "400")],
    "string":   [("typical", "abc", "2xx"), ("empty", "", "400?"), ("HTML payload", "<img src=x onerror=alert(1)>", "stored as data")],
    "int":      [("1", 1, "2xx"), ("0", 0, "400"), ("-1", -1, "400")],
}

SECURITY = [
    ("SEC-02", "no Authorization header", {"Authorization": None}, "401"),
    ("SEC-02", "malformed token", {"Authorization": "Bearer abc"}, "401/403"),
    ("SEC-02", "non-Bearer scheme", {"Authorization": "Basic {{token}}"}, "401"),
    ("SEC-03", "valid USER token on admin API", {"Authorization": "Bearer {{userToken}}"}, "403"),
    ("SEC-03", "token signed with guessed/leaked secret", {"Authorization": "Bearer {{forged}}"}, "401/403"),
    ("SEC-05", "SQL injection tautology in text input", {"payload": "' OR '1'='1"}, "200 [] / 400, never 500"),
    ("SEC-05", "UNION SELECT from users", {"payload": "x' UNION SELECT ... FROM users--"}, "no user columns leak"),
    ("SEC-04", "HTML/script payload reflected", {"payload": "<script>alert(1)</script>"}, "JSON, never text/html"),
    ("SEC-06", "role escalation via PUT /api/users/me then admin call", {}, "403"),
    ("IDOR", "other user's resource id", {"Authorization": "Bearer {{user2Token}}"}, "403/404 and unchanged"),
]


def gen_cases(ep: Endpoint, prefix: str) -> list[TestCase]:
    cases: list[TestCase] = []
    n = 0

    def add(title, tech, req, status, asserts, ref):
        nonlocal n
        n += 1
        cases.append(TestCase(f"{prefix}-GEN-{n:02d}", title, tech, f"{ep.method} {ep.path}",
                              req, status, asserts, ref))

    # EP / BVA for every input
    for p in ep.params:
        for label, value, status in PARTITIONS.get(p.kind, PARTITIONS["string"]):
            add(f"{p.name} ({p.where}): {label}", "EP/BVA", {p.where: {p.name: value}}, status,
                f"status {status}; JSON body; no 5xx", ep.section)

    # State-transition table (only for status-changing endpoints)
    if any(p.kind == "enum" and p.name == "status" for p in ep.params) or ep.path.endswith("/cancel"):
        targets = ["canceled"] if ep.path.endswith("/cancel") else STATES
        for src in STATES:
            for dst in targets:
                ok = (src, dst) in VALID_TRANSITIONS
                if ep.path.endswith("/cancel") and src == "shipping":
                    ok = False  # FR-10: user must not cancel a shipping order
                add(f"{src} -> {dst}", "ST", {"precondition": f"order in {src}", "body": {"status": dst}},
                    "200" if ok else "400", "status changed" if ok else "error + status unchanged", "FR-10")

    # Security catalogue
    for sec, label, req, status in SECURITY:
        if sec in ("SEC-02", "SEC-03", "SEC-06", "IDOR") and ep.auth == "none":
            continue
        if sec in ("SEC-05", "SEC-04") and not any(p.kind in ("text", "string") for p in ep.params):
            continue
        if sec == "SEC-03" and ep.auth != "admin":
            continue
        add(label, "SEC", req, status, f"{sec}: {status}", sec)

    # Schema
    add("response matches schema", "SCHEMA", {}, "200",
        "Content-Type application/json; body validates against JSON schema", ep.section)
    return cases


# --------------------------------------------------------------------------- 4. LLM STEP (optional)

STEP_PROMPTS = [
    "STEP 1 - analyse inputs, roles, preconditions, SEC-xx, ambiguities for: {ep}. No test cases.",
    "STEP 2 - domain partitions + BVA on every input + schema cases. Draft cases already generated by rules:\n{draft}",
    "STEP 3 - state transitions (FR-10) + security (SEC-01..07) cases missing from the draft.",
    "STEP 4 - consolidate, de-duplicate, >= 35 cases, table: ID|Title|Technique|Pre|Request|Status|Assertions|Ref",
]


def llm_extend(ep: Endpoint, draft: list[TestCase], spec: str) -> str:
    """Runs the 4 step prompts as one multi-turn conversation (not one generic prompt)."""
    try:
        import anthropic  # type: ignore
    except ImportError:
        return "(anthropic SDK not installed - LLM step skipped)"
    if not os.environ.get("ANTHROPIC_API_KEY"):
        return "(ANTHROPIC_API_KEY not set - LLM step skipped)"
    client = anthropic.Anthropic()
    msgs = [{"role": "user", "content": f"API specification:\n{spec}"}]
    transcript = []
    for tpl in STEP_PROMPTS:
        prompt = tpl.format(ep=f"{ep.method} {ep.path}",
                            draft="\n".join(f"- {c.title} [{c.technique}] -> {c.expected_status}" for c in draft))
        msgs.append({"role": "user", "content": prompt}) if msgs[-1]["role"] == "assistant" else \
            msgs.__setitem__(-1, {"role": "user", "content": msgs[-1]["content"] + "\n\n" + prompt})
        r = client.messages.create(model="claude-opus-5-5", max_tokens=8000, messages=msgs)
        text = "".join(b.text for b in r.content if b.type == "text")
        msgs.append({"role": "assistant", "content": text})
        transcript.append(f"## {prompt.splitlines()[0]}\n\n{text}")
    return "\n\n".join(transcript)


# --------------------------------------------------------------------------- 6. EXPORT

def to_markdown(cases: list[TestCase]) -> str:
    out = ["| ID | Title | Technique | Request | Expected | Assertions | Ref | Verdict |",
           "|---|---|---|---|---|---|---|---|"]
    for c in cases:
        out.append(f"| {c.id} | {c.title} | {c.technique} | `{json.dumps(c.request, ensure_ascii=False)}` | "
                   f"{c.expected_status} | {c.assertions} | {c.req_ref} | {c.verdict} |")
    return "\n".join(out)


def to_postman_skeleton(ep: Endpoint, cases: list[TestCase]) -> str:
    items = []
    for c in cases:
        items.append(f"""    {{
      id: '{c.id}', title: {json.dumps(c.title, ensure_ascii=False)}, technique: '{c.technique}', req: '{c.req_ref}',
      method: '{ep.method}', path: '{ep.path}', auth: '{ep.auth if ep.auth != "none" else "none"}',
      // TODO(human audit): set concrete request data and assertions, verdict={c.verdict}
      tests: `pm.test('{c.expected_status}', function () {{ pm.expect(pm.response.code).to.be.below(500); }});`,
    }},""")
    return "module.exports = {\n  folder: 'GENERATED " + ep.method + " " + ep.path + "',\n  cases: [\n" + "\n".join(items) + "\n  ],\n};\n"


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--spec", required=True)
    ap.add_argument("--endpoint", help='e.g. "GET /api/products"')
    ap.add_argument("--prefix", default="API")
    ap.add_argument("--out", default="generator/out")
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--llm", action="store_true")
    a = ap.parse_args(argv)

    spec = Path(a.spec).read_text(encoding="utf-8")
    eps = parse_spec(spec)
    if a.list or not a.endpoint:
        for e in eps:
            print(f"{e.method:6} {e.path:35} auth={e.auth:5} params={[p.name + ':' + p.kind for p in e.params]}")
        return 0

    method, path = a.endpoint.split(maxsplit=1)
    ep = next((e for e in eps if e.method == method and e.path == path), None)
    if not ep:
        print(f"endpoint {a.endpoint} not found in spec", file=sys.stderr)
        return 1
    cases = gen_cases(ep, a.prefix)
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    slug = re.sub(r"[^a-z0-9]+", "_", f"{method} {path}".lower()).strip("_")
    (out / f"{slug}.md").write_text(f"# Generated cases: {a.endpoint}\n\n{to_markdown(cases)}\n", encoding="utf-8")
    (out / f"{slug}.json").write_text(json.dumps([asdict(c) for c in cases], indent=2, ensure_ascii=False), encoding="utf-8")
    (out / f"{slug}.cases.js").write_text(to_postman_skeleton(ep, cases), encoding="utf-8")
    if a.llm:
        (out / f"{slug}.llm.md").write_text(llm_extend(ep, cases, spec), encoding="utf-8")
    print(f"{len(cases)} cases for {a.endpoint} -> {out}/{slug}.(md|json|cases.js)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
