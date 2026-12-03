// FR-05 Product listing & search - GET /api/products[?search=]
// Audited AI cases (FR05-AI-xx) + own extensions (FR05-EXT-xx). Dropped (INVALID): AI-19, AI-22, AI-24, AI-36.
const enc = encodeURIComponent;
const S = (k) => '/api/products?search=' + enc(k);

const schema = `
const productSchema = {
  type: 'object',
  required: ['id', 'name', 'price', 'description', 'imageUrl', 'category_id'],
  additionalProperties: false,
  properties: {
    id: { type: 'integer', minimum: 1 },
    name: { type: 'string', minLength: 1, maxLength: 255 },
    price: { type: 'number', exclusiveMinimum: 0 },
    description: { type: ['string', 'null'] },
    imageUrl: { type: ['string', 'null'] },
    category_id: { type: ['integer', 'null'] }
  }
};
const listSchema = { type: 'array', items: productSchema };`;

const isJsonArray = `
pm.test('Content-Type is application/json', function () { pm.expect(pm.response.headers.get('Content-Type') || '').to.match(/^application\\/json/); });
pm.test('body is a JSON array', function () { pm.expect(pm.response.json()).to.be.an('array'); });`;

const noLeak = `
pm.test('no SQL / stack-trace text in body', function () { pm.expect(pm.response.text()).to.not.match(/SQLITE|syntax error|SELECT |node_modules|\\.js:\\d+/i); });`;

const allNamesContain = (k) => `
pm.test('every returned name contains "${k}" (case-insensitive)', function () {
  pm.response.json().forEach(function (p) { pm.expect(String(p.name).toLowerCase()).to.include(${JSON.stringify(k.toLowerCase())}); });
});`;

const status = (c) => `pm.test('status ${c}', function () { pm.response.to.have.status(${c}); });`;
const notAllProducts = `
pm.test('injection did NOT return the whole catalogue / extra rows', function () {
  const b = pm.response.json(); pm.expect(b).to.be.an('array'); pm.expect(b.length).to.eql(0);
});`;
const noUserData = `
pm.test('no user data (emails / passwords / roles) in response', function () {
  const t = pm.response.text();
  pm.expect(t).to.not.include('@eshop.com'); pm.expect(t).to.not.include('Admin123!'); pm.expect(t).to.not.include('Test1234!');
});`;

module.exports = {
  folder: 'FR-05 Product listing & search (GET /api/products)',
  description: 'Pool A. Public endpoint. Fixtures are created through the admin API in FR05-FIX-01.',
  cases: [
    {
      id: 'FR05-FIX-01', title: 'Fixture: admin creates QA05 products (not a test case)', method: 'GET', path: '/api/products', auth: 'none',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
const admin = pm.collectionVariables.get('adminToken');
const names = [
  ['QA05 Alpha Phone', 'd'], ['QA05 alpha case', 'd'], ['QA05 Điện thoại Beta', 'd'], ['QA05 Gamma', 'uniqueDescOnlyQA05'],
  ['QA05 <img src=x onerror=alert(1)>', 'xss fixture'], ['QA05' + 'x'.repeat(251), '255 chars'], ['QA05_OLD_NAME', 'rename me'], ['QA05_TO_DELETE', 'delete me']
];
// teardown of a previous run: delete every product whose name starts with QA05 (makes the suite re-runnable without DB reset)
pm.sendRequest(lib.req('GET', '/api/products'), function (e0, r0) {
  const old = r0.json().filter(function (p) { return String(p.name).indexOf('QA05') === 0; });
  let left = old.length;
  function create() {
    names.forEach(function (n, i) {
      pm.sendRequest(lib.req('POST', '/api/products', admin, { name: n[0], price: 100000 + i, description: n[1], imageUrl: '', category_id: 1 }), function (e, r) {
        pm.collectionVariables.set('fx' + i, r.json().id);
      });
    });
  }
  if (!left) return create();
  old.forEach(function (p) {
    pm.sendRequest(lib.req('DELETE', '/api/products/' + p.id, admin), function () { if (--left === 0) create(); });
  });
});`,
      tests: `pm.collectionVariables.set('N_before', pm.response.json().length);`,
    },
    // ------------------------------------------------------------ EP / BVA / SCHEMA
    {
      id: 'FR05-AI-01', title: 'List all products without search (guest)', technique: 'EP', req: 'FR-05, API 3.1', origin: 'AI (VALID)',
      method: 'GET', path: '/api/products', auth: 'none',
      tests: `${status(200)}${isJsonArray}
const b = pm.response.json();
pm.collectionVariables.set('N', b.length);
pm.test('contains the 5 seeded products + 8 fixtures', function () { pm.expect(b.length).to.be.at.least(13); });
pm.test('all ids are unique', function () { const ids = b.map(function (p) { return p.id; }); pm.expect(new Set(ids).size).to.eql(ids.length); });
pm.collectionVariables.set('fullList', JSON.stringify(b));`,
    },
    {
      id: 'FR05-AI-02', title: 'Each item matches the product JSON schema (no extra fields)', technique: 'SCHEMA', req: 'FR-05, FR-15, API 3.3', origin: 'AI (INCOMPLETE -> added additionalProperties:false and integer id/category_id)',
      method: 'GET', path: '/api/products', auth: 'none',
      tests: `${status(200)}${schema}
pm.test('response matches list schema', function () { pm.response.to.have.jsonSchema(listSchema); });`,
    },
    {
      id: 'FR05-AI-03', title: 'Search response Content-Type is JSON', technique: 'SCHEMA', req: 'FR-05, SEC-04', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05'), auth: 'none', tests: `${status(200)}${isJsonArray}`,
    },
    {
      id: 'FR05-AI-04', title: 'Search by exact full name', technique: 'EP', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05 Alpha Phone'), auth: 'none',
      tests: `${status(200)}
pm.test('contains QA05 Alpha Phone', function () { pm.expect(pm.response.json().map(function (p) { return p.name; })).to.include('QA05 Alpha Phone'); });${allNamesContain('QA05 Alpha Phone')}`,
    },
    {
      id: 'FR05-AI-05', title: 'Search by partial substring', technique: 'EP', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('lpha Pho'), auth: 'none',
      tests: `${status(200)}
pm.test('contains QA05 Alpha Phone', function () { pm.expect(pm.response.json().map(function (p) { return p.name; })).to.include('QA05 Alpha Phone'); });${allNamesContain('lpha pho')}`,
    },
    {
      id: 'FR05-AI-06', title: 'Search is case-insensitive (ASCII)', technique: 'EP', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('qa05 ALPHA'), auth: 'none',
      tests: `${status(200)}
pm.test('returns both QA05 Alpha Phone and QA05 alpha case', function () { const n = pm.response.json().map(function (p) { return p.name; }); pm.expect(n).to.include.members(['QA05 Alpha Phone', 'QA05 alpha case']); });${allNamesContain('qa05 alpha')}`,
    },
    {
      id: 'FR05-AI-07', title: 'No-match keyword returns empty array (200, not 404)', technique: 'EP', req: 'FR-05 empty state', origin: 'AI (VALID)',
      method: 'GET', path: S('zzzxqqq_nomatch_QA05'), auth: 'none',
      tests: `${status(200)}
pm.test('body is exactly []', function () { pm.expect(pm.response.json()).to.eql([]); });`,
    },
    {
      id: 'FR05-AI-08', title: 'Description-only keyword does not match (search by name only)', technique: 'EP', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('uniqueDescOnlyQA05'), auth: 'none',
      tests: `${status(200)}
pm.test('body is []', function () { pm.expect(pm.response.json()).to.eql([]); });`,
    },
    {
      id: 'FR05-AI-09', title: 'Empty search parameter returns all products', technique: 'BVA', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: '/api/products?search=', auth: 'none',
      tests: `${status(200)}
pm.test('length equals full list N', function () { pm.expect(pm.response.json().length).to.eql(Number(pm.collectionVariables.get('N'))); });`,
    },
    {
      id: 'FR05-AI-10', title: 'Whitespace-only search is handled gracefully', technique: 'BVA', req: 'FR-05', origin: 'AI (INVALID: "trimmed -> N" is not in spec; oracle corrected to 200 + JSON array)',
      method: 'GET', path: S('   '), auth: 'none',
      tests: `${status(200)}${isJsonArray}${noLeak}`,
    },
    {
      id: 'FR05-AI-11', title: 'Single-character keyword (min non-empty length)', technique: 'BVA', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('Q'), auth: 'none',
      tests: `${status(200)}${allNamesContain('q')}
pm.test('contains the QA05 fixtures', function () { pm.expect(pm.response.json().filter(function (p) { return p.name.indexOf('QA05') === 0; }).length).to.be.at.least(8); });`,
    },
    {
      id: 'FR05-AI-12', title: '255-character keyword matches the 255-character product', technique: 'BVA', req: 'FR-05, FR-15', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05' + 'x'.repeat(251)), auth: 'none',
      tests: `${status(200)}
pm.test('exactly 1 item with 255-char name', function () { const b = pm.response.json(); pm.expect(b.length).to.eql(1); pm.expect(b[0].name.length).to.eql(255); });`,
    },
    {
      id: 'FR05-AI-13', title: 'Over-long keyword (5000 chars) handled gracefully', technique: 'BVA', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('a'.repeat(5000)), auth: 'none',
      tests: `${status(200)}
pm.test('body is []', function () { pm.expect(pm.response.json()).to.eql([]); });${noLeak}`,
    },
    {
      id: 'FR05-AI-14', title: 'Vietnamese keyword with diacritics', technique: 'EP', req: 'FR-05, FR-21', origin: 'AI (VALID)',
      method: 'GET', path: S('Điện thoại'), auth: 'none',
      tests: `${status(200)}
pm.test('contains "QA05 Điện thoại Beta" byte-for-byte', function () { pm.expect(pm.response.json().map(function (p) { return p.name; })).to.include('QA05 Điện thoại Beta'); });`,
    },
    {
      id: 'FR05-AI-15', title: 'LIKE wildcard "%" is treated literally', technique: 'EP/SEC', req: 'FR-05, SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR05-03',
      method: 'GET', path: S('%'), auth: 'none',
      tests: `${status(200)}
pm.test('no product name contains "%" -> body must be []', function () { pm.expect(pm.response.json().length).to.eql(0); });`,
    },
    {
      id: 'FR05-AI-16', title: 'XSS payload in search is never returned as HTML', technique: 'SEC', req: 'FR-05, SEC-04', origin: 'AI (INCOMPLETE: only payloads without a quote; error path added as FR05-EXT-01)',
      method: 'GET', path: S('<script>alert(1)</script>'), auth: 'none', headers: [{ key: 'Accept', value: 'text/html' }],
      tests: `${status(200)}${isJsonArray}
pm.test('payload not reflected', function () { pm.expect(pm.response.text()).to.not.include('<script>'); });`,
    },
    {
      id: 'FR05-AI-17', title: 'Public endpoint: guest, user and admin get identical results', technique: 'EP/SEC', req: 'FR-05, SEC-02', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05'), auth: 'none',
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
const guest = pm.response.json();
pm.sendRequest(lib.req('GET', '/api/products?search=QA05', pm.collectionVariables.get('userToken')), function (e, r1) {
  pm.sendRequest(lib.req('GET', '/api/products?search=QA05', pm.collectionVariables.get('adminToken')), function (e2, r2) {
    pm.test('user response deep-equals guest response', function () { pm.expect(r1.json()).to.eql(guest); });
    pm.test('admin response deep-equals guest response', function () { pm.expect(r2.json()).to.eql(guest); });
  });
});`,
    },
    {
      id: 'FR05-AI-18', title: 'Repeated / unknown query parameters do not break the endpoint', technique: 'EP', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: '/api/products?search=Alpha&search=Gamma&foo=bar&page=2&limit=1', auth: 'none',
      tests: `pm.test('no 5xx', function () { pm.expect(pm.response.code).to.be.below(500); });${isJsonArray}${noLeak}`,
    },
    // ------------------------------------------------------------ data-state
    {
      id: 'FR05-AI-20', title: 'Absent -> Created: new product appears in list and search', technique: 'ST', req: 'FR-05, FR-15', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05_NEW_STATE'), auth: 'none',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('POST', '/api/products', pm.collectionVariables.get('adminToken'), { name: 'QA05_NEW_STATE', price: 123000, description: 'd', imageUrl: '', category_id: 1 }), function () {});`,
      tests: `${status(200)}
pm.test('exactly 1 item QA05_NEW_STATE with price 123000, category 1', function () {
  const b = pm.response.json(); pm.expect(b.length).to.eql(1); pm.expect(b[0]).to.include({ name: 'QA05_NEW_STATE', price: 123000, category_id: 1 });
});`,
    },
    {
      id: 'FR05-AI-21', title: 'Created -> Renamed: search finds new name only', technique: 'ST', req: 'FR-05, FR-15', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05_RENAMED'), auth: 'none',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
const id = pm.collectionVariables.get('fx6');
pm.sendRequest(lib.req('PUT', '/api/products/' + id, pm.collectionVariables.get('adminToken'), { name: 'QA05_RENAMED', price: 150000, description: 'd', imageUrl: '', category_id: 1 }), function () {});`,
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
pm.test('new name found with same id and new price', function () { const b = pm.response.json(); pm.expect(b.length).to.eql(1); pm.expect(String(b[0].id)).to.eql(String(pm.collectionVariables.get('fx6'))); pm.expect(b[0].price).to.eql(150000); });
pm.sendRequest(lib.req('GET', '/api/products?search=QA05_OLD_NAME'), function (e, r) { pm.test('old name no longer found', function () { pm.expect(r.json()).to.eql([]); }); });`,
    },
    {
      id: 'FR05-AI-23', title: 'Created -> Deleted: product disappears from list and search', technique: 'ST', req: 'FR-05, FR-15', origin: 'AI (VALID)',
      method: 'GET', path: '/api/products', auth: 'none',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('DELETE', '/api/products/' + pm.collectionVariables.get('fx7'), pm.collectionVariables.get('adminToken')), function () {});`,
      tests: `${status(200)}
const id = String(pm.collectionVariables.get('fx7'));
pm.test('deleted id not in list', function () { pm.expect(pm.response.json().map(function (p) { return String(p.id); })).to.not.include(id); });
pm.test('search QA05_TO_DELETE is []', function () { pm.expect(pm.response.json().filter(function (p) { return p.name === 'QA05_TO_DELETE'; })).to.eql([]); });`,
    },
    {
      id: 'FR05-AI-25', title: 'Non-admin create attempt must not change the public list', technique: 'ST/SEC', req: 'FR-12, SEC-02, SEC-03', origin: 'AI (VALID)', bug: 'BUG-FR05-04',
      method: 'GET', path: S('QA05_HACK'), auth: 'none',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('POST', '/api/products', pm.collectionVariables.get('userToken'), { name: 'QA05_HACK', price: 1000, description: 'by user', imageUrl: '', category_id: 1 }), function (e, r) {
  pm.collectionVariables.set('hackStatus', r.code);
});`,
      tests: `${status(200)}
pm.test('user POST /api/products is rejected with 403', function () { pm.expect(Number(pm.collectionVariables.get('hackStatus'))).to.eql(403); });
pm.test('QA05_HACK does not appear in search', function () { pm.expect(pm.response.json()).to.eql([]); });`,
    },
    {
      id: 'FR05-AI-26', title: 'Repeated reads are idempotent (no side effects)', technique: 'ST', req: 'FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05'), auth: 'none',
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
const first = pm.response.json();
pm.sendRequest(lib.req('GET', '/api/products?search=QA05'), function (e, r) {
  pm.test('second read deep-equals first read', function () { pm.expect(r.json()).to.eql(first); });
});`,
    },
    // ------------------------------------------------------------ security
    {
      id: 'FR05-AI-27', title: "SQL injection: tautology ' OR '1'='1", technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR05-01',
      method: 'GET', path: S("' OR '1'='1"), auth: 'none', tests: `${status(200)}${notAllProducts}`,
    },
    {
      id: 'FR05-AI-28', title: "SQL injection: comment truncation %' --", technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR05-01',
      method: 'GET', path: S("%' -- "), auth: 'none', tests: `${status(200)}${notAllProducts}${noLeak}`,
    },
    {
      id: 'FR05-AI-29', title: 'SQL injection: UNION SELECT exfiltrates users table', technique: 'SEC', req: 'SEC-05, SEC-01', origin: 'AI (VALID, reduced to the 6-column variant)', bug: 'BUG-FR05-01',
      method: 'GET', path: S("x' UNION SELECT id,email,password,role,name,id FROM users--"), auth: 'none',
      tests: `${status(200)}${notAllProducts}${noUserData}`,
    },
    {
      id: 'FR05-AI-30', title: 'SQL injection: boolean-blind oracle (AND 1=1 vs AND 1=2)', technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR05-01',
      method: 'GET', path: S("QA05%' AND 1=1 --"), auth: 'none',
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
const t = pm.response.json();
pm.sendRequest(lib.req('GET', '/api/products?search=' + encodeURIComponent("QA05%' AND 1=2 --")), function (e, r) {
  pm.test('TRUE and FALSE payloads give identical results (no boolean oracle)', function () { pm.expect(r.json()).to.eql(t); });
  pm.test('TRUE payload returns [] (treated as literal text)', function () { pm.expect(t).to.eql([]); });
});`,
    },
    {
      id: 'FR05-AI-31', title: 'SQL injection: stacked DROP TABLE does not modify data', technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR05-01',
      method: 'GET', path: S("'; DROP TABLE products; --"), auth: 'none',
      tests: `${status(200)}${notAllProducts}
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('GET', '/api/products'), function (e, r) { pm.test('products table still intact', function () { pm.expect(r.code).to.eql(200); pm.expect(r.json().length).to.be.at.least(5); }); });`,
    },
    {
      id: 'FR05-AI-32', title: 'Single quote must not cause 500 / leak internals', technique: 'SEC', req: 'SEC-05 (information disclosure)', origin: 'AI (VALID)', bug: 'BUG-FR05-02',
      method: 'GET', path: S("'"), auth: 'none',
      tests: `${status(200)}${isJsonArray}${noLeak}`,
    },
    {
      id: 'FR05-AI-33', title: 'Stored-XSS product name returned as inert JSON string', technique: 'SEC', req: 'SEC-04, FR-05', origin: 'AI (VALID)',
      method: 'GET', path: S('QA05 <img'), auth: 'none',
      tests: `${status(200)}${isJsonArray}
pm.test('exactly 1 item, name returned literally', function () { const b = pm.response.json(); pm.expect(b.length).to.eql(1); pm.expect(b[0].name).to.eql('QA05 <img src=x onerror=alert(1)>'); });`,
    },
    {
      id: 'FR05-AI-34', title: 'Invalid / forged / wrong-scheme token does not break the public read', technique: 'SEC', req: 'SEC-02, SEC-03', origin: 'AI (INCOMPLETE: forged token signed with the secret leaked in the repo added as FR18-EXT-03)',
      method: 'GET', path: S('QA05'), auth: 'Bearer invalid.jwt.token',
      tests: `${status(200)}${isJsonArray}
pm.test('same item count as guest search', function () { pm.expect(pm.response.json().length).to.be.at.least(7); });`,
    },
    {
      id: 'FR05-AI-35', title: 'List response contains no sensitive data', technique: 'SEC', req: 'SEC-01', origin: 'AI (VALID)',
      method: 'GET', path: '/api/products', auth: 'none',
      tests: `${status(200)}${noUserData}
pm.test('no sensitive keys', function () { pm.response.json().forEach(function (p) { pm.expect(p).to.not.have.any.keys('password', 'email', 'role', 'token', 'reset_token', 'user_id'); }); });`,
    },
    // ------------------------------------------------------------ own extensions (AI missed)
    {
      id: 'FR05-EXT-01', title: 'Reflected XSS through the HTML DB-error page', technique: 'SEC', req: 'SEC-04, SEC-05, FR-05 (safe display)', origin: 'Student extension', bug: 'BUG-FR05-02',
      method: 'GET', path: S("x' '<img src=x onerror=alert(1)>"), auth: 'none',
      tests: `
pm.test('no 5xx for any search input', function () { pm.expect(pm.response.code).to.be.below(500); });
pm.test('Content-Type is never text/html', function () { pm.expect(pm.response.headers.get('Content-Type') || '').to.not.include('text/html'); });
pm.test('payload <img ... onerror> is not reflected', function () { pm.expect(pm.response.text()).to.not.include('<img src=x onerror=alert(1)>'); });`,
    },
    {
      id: 'FR05-EXT-02', title: 'Blind SQLi extracts admin password character by character', technique: 'SEC', req: 'SEC-05, SEC-01', origin: 'Student extension', bug: 'BUG-FR05-01',
      method: 'GET', path: S("zzz' OR (SELECT substr(password,1,1) FROM users WHERE role='admin')='A' --"), auth: 'none',
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
const hitA = pm.response.json().length;
pm.sendRequest(lib.req('GET', '/api/products?search=' + encodeURIComponent("zzz' OR (SELECT substr(password,1,1) FROM users WHERE role='admin')='B' --")), function (e, r) {
  pm.test('response must not depend on secret data (A vs B guesses equal)', function () { pm.expect(hitA).to.eql(r.json().length); });
});`,
    },
    {
      id: 'FR05-EXT-03', title: 'Search results are a subset of the full list (no injected / foreign rows)', technique: 'SCHEMA/SEC', req: 'FR-05, SEC-05', origin: 'Student extension', bug: 'BUG-FR05-01',
      method: 'GET', path: S("x' UNION SELECT 999,'FAKE <b>row</b>',1,'d','',1--"), auth: 'none',
      tests: `
const full = JSON.parse(pm.collectionVariables.get('fullList') || '[]').map(function (p) { return JSON.stringify(p); });
pm.test('every returned item exists in the unfiltered catalogue', function () {
  pm.response.json().forEach(function (p) { pm.expect(full).to.include(JSON.stringify(p)); });
});`,
    },
    {
      id: 'FR05-EXT-04', title: 'Vietnamese case-insensitivity consistent with ASCII (BÀN PHÍM)', technique: 'EP', req: 'FR-05, FR-21', origin: 'Student extension', bug: 'BUG-FR05-05',
      method: 'GET', path: S('BÀN PHÍM'), auth: 'none',
      tests: `${status(200)}
pm.test('upper-case Vietnamese keyword finds "Bàn phím cơ Keychron Q1" like "IPHONE" finds "iPhone"', function () {
  pm.expect(pm.response.json().map(function (p) { return p.name; })).to.include('Bàn phím cơ Keychron Q1');
});`,
    },
    {
      id: 'FR05-EXT-05', title: 'List item equals product detail for the same id (cross-endpoint schema)', technique: 'SCHEMA', req: 'FR-05, FR-06', origin: 'Student extension (observation, = issue #1)', bug: 'OBS (#1)',
      method: 'GET', path: '/api/products/2', auth: 'none',
      tests: `${status(200)}
const full = JSON.parse(pm.collectionVariables.get('fullList') || '[]');
const inList = full.filter(function (p) { return p.id === 2; })[0];
pm.test('detail of id 2 deep-equals its list item (price stays a number)', function () { pm.expect(pm.response.json()).to.eql(inList); });`,
    },
    {
      id: 'FR05-EXT-06', title: 'Response does not disclose server technology (X-Powered-By)', technique: 'SEC', req: 'SEC hardening (OWASP A05)', origin: 'Student extension (observation)', bug: 'OBS-FR05-02',
      method: 'GET', path: '/api/products', auth: 'none',
      tests: `${status(200)}
pm.test('no X-Powered-By header', function () { pm.expect(pm.response.headers.has('X-Powered-By')).to.eql(false); });`,
    },
  ],
};
