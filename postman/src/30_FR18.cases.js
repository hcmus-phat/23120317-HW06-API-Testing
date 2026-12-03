// FR-18 Order management (admin) - GET /api/admin/orders, PUT /api/admin/orders/:id/status
// Merged into FR-10 (same request + oracle, not re-executed): AI-20, AI-21, AI-22, AI-23, AI-24, AI-28, AI-29.
// FR18-EXT-01 (stored XSS in admin UI) is a manual UI test, see testcases/FR18_testcases.md.

const pre = (state, extra, opts) => `
const lib = eval(pm.collectionVariables.get('lib'));
lib.prepareOrder('${state}', function () {${extra || ''}}${opts ? ', ' + JSON.stringify(opts) : ''});`;
const rb = (expected) => `
(function () { const lib = eval(pm.collectionVariables.get('lib')); const id = pm.collectionVariables.get('orderId');
  lib.getOrder(id, function (o) { pm.test('read-back: order ' + id + ' status is "${expected}"', function () { pm.expect(o && o.status).to.eql('${expected}'); }); }); })();`;
const status = (c) => `pm.test('status ${c}', function () { pm.response.to.have.status(${c}); });`;
const statusIn = (arr) => `pm.test('status in ${JSON.stringify(arr)}', function () { pm.expect(${JSON.stringify(arr)}).to.include(pm.response.code); });`;
const jsonErr = `
pm.test('JSON error body', function () {
  pm.expect(pm.response.headers.get('Content-Type') || '').to.include('application/json');
  const b = pm.response.json(); pm.expect(b).to.not.be.an('array'); pm.expect(String(b.error || b.message || '')).to.not.be.empty;
});`;
const noOrders = `
pm.test('no order data leaked', function () { pm.expect(pm.response.text()).to.not.include('shipping_address'); });`;
const noLeak = `
pm.test('no stack trace / SQL / HTML in body', function () { pm.expect(pm.response.text()).to.not.match(/<html|<pre>| at |node_modules|SQLITE|SELECT /); });`;

const list = (id, title, extra) => Object.assign({ id, title, technique: 'EP', req: 'FR-18, FR-12', method: 'GET', path: '/api/admin/orders', auth: 'admin' }, extra);
const put = (id, title, body, extra) => Object.assign({ id, title, technique: 'EP', req: 'FR-18', method: 'PUT', path: '/api/admin/orders/{{orderId}}/status', auth: 'admin', body }, extra);

// several bodies against the same fresh pending order, executed from the test script
const multiBody = (bodies, expectCodes) => `
const lib = eval(pm.collectionVariables.get('lib'));
const id = pm.collectionVariables.get('orderId');
const bodies = ${JSON.stringify(bodies)};
bodies.forEach(function (b) {
  pm.sendRequest(lib.req('PUT', '/api/admin/orders/' + id + '/status', pm.collectionVariables.get('adminToken'), b), function (e, r) {
    pm.test('body ' + JSON.stringify(b).slice(0, 40) + ' -> ${expectCodes}', function () { pm.expect(${JSON.stringify(expectCodes.split('/').map(Number))}).to.include(r.code); });
  });
});`;

const orderSchema = `
const orderSchema = { type: 'array', minItems: 1, items: { type: 'object',
  required: ['id', 'user_id', 'total_amount', 'status', 'shipping_address', 'created_at'],
  properties: {
    id: { type: 'integer', minimum: 1 }, user_id: { type: ['integer', 'null'] }, total_amount: { type: 'number' },
    status: { enum: ['pending', 'confirmed', 'shipping', 'delivered', 'canceled'] },
    shipping_address: { type: ['string', 'null'] }, created_at: { type: 'string' }, user_name: { type: ['string', 'null'] } } } };`;

// HS256 signer (CryptoJS is available in the Postman sandbox)
const signer = `
const CJ = require('crypto-js');
function b64u(s) { return CJ.enc.Base64.stringify(s).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_'); }
function sign(payload, secret) {
  const h = b64u(CJ.enc.Utf8.parse(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const p = b64u(CJ.enc.Utf8.parse(JSON.stringify(payload)));
  return h + '.' + p + '.' + b64u(CJ.HmacSHA256(h + '.' + p, secret));
}`;

module.exports = {
  folder: 'FR-18 Order management - admin (GET /api/admin/orders, PUT /api/admin/orders/:id/status)',
  description: 'Pool C. Access control, input validation, listing, schema. Transition matrix lives in FR-10.',
  cases: [
    // ------------------------------------------------ listing
    list('FR18-AI-01', 'Admin lists all orders: schema and Content-Type', {
      technique: 'EP/SCHEMA', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(200)}${orderSchema}
pm.test('application/json', function () { pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'); });
pm.test('matches order list schema', function () { pm.response.to.have.jsonSchema(orderSchema); });
pm.collectionVariables.set('N_orders', pm.response.json().length);`,
    }),
    list('FR18-AI-02', 'List contains the orders of every user', {
      origin: 'AI (VALID)', prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
lib.prepareOrder('pending', function () {}, { varName: 'orderA' });
lib.prepareOrder('pending', function () {}, { varName: 'orderB', ownerTokenVar: 'user2Token' });`,
      tests: `${status(200)}
const b = pm.response.json(); const ids = b.map(function (o) { return String(o.id); });
pm.test('contains orderA (user1) and orderB (user2)', function () { pm.expect(ids).to.include.members([String(pm.collectionVariables.get('orderA')), String(pm.collectionVariables.get('orderB'))]); });
pm.test('>= 2 distinct user_id', function () { pm.expect(new Set(b.map(function (o) { return o.user_id; })).size).to.be.at.least(2); });`,
    }),
    list('FR18-AI-03', 'List without Authorization header', { technique: 'SEC', req: 'SEC-02', origin: 'AI (VALID)', auth: 'none', tests: `${status(401)}${jsonErr}${noOrders}` }),
    list('FR18-AI-04', 'List with malformed token "Bearer not-a-jwt"', { technique: 'SEC', req: 'SEC-02', origin: 'AI (INCOMPLETE: 401 only -> 401/403)', auth: 'Bearer not-a-jwt', tests: `${statusIn([401, 403])}${jsonErr}${noOrders}` }),
    list('FR18-AI-05', 'List with a valid USER token is forbidden', { technique: 'SEC', req: 'SEC-03, FR-12', origin: 'AI (VALID)', bug: 'BUG-FR18-01', auth: 'user', tests: `${status(403)}${noOrders}` }),
    list('FR18-AI-06', 'Unknown query params incl. injection string are ignored', {
      technique: 'EP/SEC', req: 'SEC-05', origin: 'AI (VALID)', path: "/api/admin/orders?user_id=2&status=pending'%20OR%20'1'='1",
      tests: `${status(200)}
pm.test('same length as unfiltered list', function () { pm.expect(pm.response.json().length).to.be.at.least(Number(pm.collectionVariables.get('N_orders'))); });${noLeak}`,
    }),
    // ------------------------------------------------ status update: valid + :id partitions
    put('FR18-AI-07', 'Valid update pending -> confirmed: response and side effects', { status: 'confirmed' }, {
      technique: 'EP/SCHEMA/ST', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(200)}
pm.test('JSON object with message', function () { pm.expect(pm.response.json().message).to.be.a('string'); });${rb('confirmed')}`,
    }),
    put('FR18-AI-08', ':id lower boundary 0', { status: 'confirmed' }, { technique: 'BVA', origin: 'AI (VALID)', path: '/api/admin/orders/0/status', tests: `${status(404)}${jsonErr}` }),
    put('FR18-AI-08b', ':id lower boundary -1', { status: 'confirmed' }, { technique: 'BVA', origin: 'AI (VALID)', path: '/api/admin/orders/-1/status', tests: `${status(404)}${jsonErr}` }),
    put('FR18-AI-09', ':id = max + 1 (non-existent)', { status: 'confirmed' }, {
      technique: 'BVA', origin: 'AI (VALID)', path: '/api/admin/orders/{{maxPlus1}}/status',
      prerequest: pre('pending', `pm.collectionVariables.set('maxPlus1', Number(pm.collectionVariables.get('orderId')) + 1);`),
      tests: `${status(404)}${jsonErr}`,
    }),
    put('FR18-AI-10', ':id overflow 9999999999999999999', { status: 'confirmed' }, { technique: 'BVA', origin: 'AI (VALID)', path: '/api/admin/orders/9999999999999999999/status', tests: `${status(404)}${jsonErr}${noLeak}` }),
    put('FR18-AI-11', 'Non-numeric / SQL-injection :id', { status: 'confirmed' }, {
      technique: 'EP/SEC', req: 'SEC-05', origin: 'AI (INCOMPLETE: 400 only -> 400/404; spec does not fix the code)',
      path: "/api/admin/orders/1;UPDATE%20orders%20SET%20status='delivered'/status", prerequest: pre('pending'),
      tests: `${statusIn([400, 404])}${noLeak}${rb('pending')}`,
    }),
    // ------------------------------------------------ status body partitions
    put('FR18-AI-12', 'status outside the enum (completed / cancelled / confirme)', { status: 'completed' }, {
      technique: 'EP', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${jsonErr}${multiBody([{ status: 'cancelled' }, { status: 'confirme' }], '400')}${rb('pending')}`,
    }),
    put('FR18-AI-13', 'status case / whitespace variants', { status: 'CONFIRMED' }, {
      technique: 'EP', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${multiBody([{ status: 'Confirmed' }, { status: ' confirmed ' }], '400')}${rb('pending')}`,
    }),
    put('FR18-AI-14', 'status missing / empty / null', {}, {
      technique: 'EP/BVA', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${jsonErr}${multiBody([{ status: '' }, { status: null }], '400')}${rb('pending')}`,
    }),
    put('FR18-AI-15', 'status with wrong JSON type', { status: ['confirmed'] }, {
      technique: 'EP', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${multiBody([{ status: 1 }, { status: true }, { status: { v: 'confirmed' } }], '400')}${rb('pending')}`,
    }),
    put('FR18-AI-16', 'Malformed JSON body returns a JSON 400 without stack trace', '{status: confirmed', {
      technique: 'EP', origin: 'AI (VALID)', bug: 'BUG-FR18-02', prerequest: pre('pending'),
      tests: `${status(400)}${jsonErr}${noLeak}${rb('pending')}`,
    }),
    put('FR18-AI-16b', 'Over-long status (10 000 chars)', { status: 'a'.repeat(10000) }, {
      technique: 'BVA', origin: 'AI (VALID)', prerequest: pre('pending'), tests: `${status(400)}${jsonErr}${rb('pending')}`,
    }),
    put('FR18-AI-17', 'Extra body fields are not applied (mass assignment)', { status: 'confirmed', total_amount: 1, user_id: 999, shipping_address: 'hacked' }, {
      technique: 'EP/SEC', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(200)}
(function () { const lib = eval(pm.collectionVariables.get('lib')); lib.getOrder(pm.collectionVariables.get('orderId'), function (o) {
  pm.test('only status changed', function () { pm.expect(o.status).to.eql('confirmed'); pm.expect(o.total_amount).to.eql(200000); pm.expect(o.shipping_address).to.not.eql('hacked'); pm.expect(o.user_id).to.not.eql(999); }); }); })();`,
    }),
    put('FR18-AI-18', 'Update without token / with malformed token', { status: 'confirmed' }, {
      technique: 'SEC', req: 'SEC-02', origin: 'AI (INCOMPLETE: 401 only for malformed -> 401/403)', auth: 'none', prerequest: pre('pending'),
      tests: `${status(401)}${jsonErr}
const lib = eval(pm.collectionVariables.get('lib'));
const r0 = lib.req('PUT', '/api/admin/orders/' + pm.collectionVariables.get('orderId') + '/status', null, { status: 'confirmed' });
r0.header.push({ key: 'Authorization', value: 'Bearer not-a-jwt' });
pm.sendRequest(r0, function (e, r) { pm.test('malformed token -> 401/403', function () { pm.expect([401, 403]).to.include(r.code); }); });${rb('pending')}`,
    }),
    // ------------------------------------------------ admin-side state checks not in FR-10 suite
    put('FR18-AI-19', 'Full path keeps total_amount and shipping_address unchanged', { status: 'delivered' }, {
      technique: 'ST', req: 'FR-10, FR-18', origin: 'AI (VALID)', prerequest: pre('shipping'),
      tests: `${status(200)}
(function () { const lib = eval(pm.collectionVariables.get('lib')); lib.getOrder(pm.collectionVariables.get('orderId'), function (o) {
  pm.test('delivered with data unchanged', function () { pm.expect(o.status).to.eql('delivered'); pm.expect(o.total_amount).to.eql(200000); pm.expect(o.shipping_address).to.eql('227 Nguyen Van Cu, Q5, TP.HCM'); }); }); })();`,
    }),
    put('FR18-AI-25', 'delivered is final for all 4 targets', { status: 'pending' }, {
      technique: 'ST', req: 'FR-10', origin: 'AI (VALID)', prerequest: pre('delivered'),
      tests: `${status(400)}${multiBody([{ status: 'confirmed' }, { status: 'shipping' }, { status: 'canceled' }], '400')}${rb('delivered')}`,
    }),
    put('FR18-AI-26', 'canceled is final for all 4 targets', { status: 'pending' }, {
      technique: 'ST', req: 'FR-10, FR-13', origin: 'AI (VALID)', bug: 'BUG-FR10-02', prerequest: pre('canceled'),
      tests: `${status(400)}${multiBody([{ status: 'confirmed' }, { status: 'shipping' }, { status: 'delivered' }], '400')}${rb('canceled')}`,
    }),
    put('FR18-AI-27', 'Same-state pending -> pending rejected', { status: 'pending' }, { technique: 'ST', req: 'FR-10', origin: 'AI (VALID)', prerequest: pre('pending'), tests: `${status(400)}${jsonErr}${rb('pending')}` }),
    list('FR18-AI-30', 'Data state: list reflects a new order and its status change', {
      technique: 'ST', origin: 'AI (VALID)', prerequest: pre('confirmed'),
      tests: `${status(200)}
const o = pm.response.json().filter(function (x) { return String(x.id) === String(pm.collectionVariables.get('orderId')); })[0];
pm.test('new order present with status confirmed and owner user1', function () { pm.expect(o.status).to.eql('confirmed'); pm.expect(String(o.user_id)).to.eql(String(pm.collectionVariables.get('userId'))); });`,
    }),
    // ------------------------------------------------ security
    list('FR18-AI-31', 'Forged JWT: role changed to admin without re-signing', {
      technique: 'SEC', req: 'SEC-02, SEC-03', origin: 'AI (INCOMPLETE: 401 only -> 401/403)', auth: 'Bearer {{forgedRoleToken}}',
      prerequest: `
const t = pm.collectionVariables.get('userToken').split('.');
const p = JSON.parse(atob(t[1].replace(/-/g, '+').replace(/_/g, '/'))); p.role = 'admin';
pm.collectionVariables.set('forgedRoleToken', t[0] + '.' + btoa(JSON.stringify(p)).replace(/=+$/, '') + '.' + t[2]);`,
      tests: `${statusIn([401, 403])}${noOrders}`,
    }),
    list('FR18-AI-32', 'JWT with alg:none', {
      technique: 'SEC', req: 'SEC-02, SEC-03', origin: 'AI (INCOMPLETE: 401 only -> 401/403)',
      auth: 'Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpZCI6MSwicm9sZSI6ImFkbWluIn0.', tests: `${statusIn([401, 403])}${noOrders}`,
    }),
    list('FR18-AI-33', 'Expired admin token is rejected', {
      technique: 'SEC', req: 'SEC-02', origin: 'AI (INCOMPLETE: SUT never issues exp -> token crafted with the leaked secret, exp in the past)', auth: 'Bearer {{expiredAdminToken}}',
      prerequest: `${signer}
pm.collectionVariables.set('expiredAdminToken', sign({ id: 1, role: 'admin', iat: 1600000000, exp: 1600000600 }, 'super_secret_key_that_should_not_be_here'));`,
      tests: `${statusIn([401, 403])}${noOrders}`,
    }),
    put('FR18-AI-34', 'User changes status of own shipping order via admin route', { status: 'canceled' }, {
      technique: 'SEC', req: 'SEC-03, FR-10, FR-12', origin: 'AI (VALID)', bug: 'BUG-FR18-01', auth: 'user', prerequest: pre('shipping'),
      tests: `${status(403)}${rb('shipping')}`,
    }),
    put('FR18-AI-35', "User cancels ANOTHER user's order via admin route", { status: 'canceled' }, {
      technique: 'SEC', req: 'SEC-03, FR-12', origin: 'AI (VALID)', bug: 'BUG-FR18-01', auth: 'user',
      prerequest: pre('pending', '', { ownerTokenVar: 'user2Token' }), tests: `${status(403)}${rb('pending')}`,
    }),
    list('FR18-AI-36', 'XSS payload in shipping_address returned literally as JSON', {
      technique: 'SEC', req: 'FR-18, SEC-04', origin: 'AI (VALID at API level; UI part = FR18-EXT-01)',
      prerequest: pre('pending', '', { address: "<script>alert('xss')</script><img src=x onerror=alert(1)>" }),
      tests: `${status(200)}
const o = pm.response.json().filter(function (x) { return String(x.id) === String(pm.collectionVariables.get('orderId')); })[0];
pm.test('application/json', function () { pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json'); });
pm.test('shipping_address returned exactly as submitted', function () { pm.expect(o.shipping_address).to.eql("<script>alert('xss')</script><img src=x onerror=alert(1)>"); });`,
    }),
    put('FR18-AI-37', 'SQL injection in status body field', { status: "canceled', total_amount=0 --" }, {
      technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${rb('pending')}
(function () { const lib = eval(pm.collectionVariables.get('lib')); lib.getOrder(pm.collectionVariables.get('orderId'), function (o) {
  pm.test('total_amount unchanged', function () { pm.expect(o.total_amount).to.eql(200000); }); }); })();`,
    }),
    put('FR18-AI-38', 'Error responses do not disclose internals (raw body "{")', '{', {
      technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', bug: 'BUG-FR18-02', path: '/api/admin/orders/abc/status',
      tests: `${status(400)}${noLeak}`,
    }),
    list('FR18-AI-39', 'Order list does not expose user secrets', {
      technique: 'SEC', req: 'SEC-01', origin: 'AI (VALID)',
      tests: `${status(200)}
pm.test('no password / reset_token / JWT values', function () {
  pm.response.json().forEach(function (o) { pm.expect(o).to.not.have.any.keys('password', 'reset_token', 'resetToken', 'email'); });
  pm.expect(pm.response.text()).to.not.match(/eyJ[A-Za-z0-9_-]+\\./);
});`,
    }),
    // ------------------------------------------------ own extensions
    put('FR18-EXT-02', 'Status update without Content-Type (no JSON body) must not crash', undefined, {
      technique: 'EP/SEC', req: 'FR-18, SEC-05 (info disclosure)', origin: 'Student extension', bug: 'BUG-FR18-02', prerequest: pre('pending'),
      tests: `${status(400)}${jsonErr}${noLeak}${rb('pending')}`,
    }),
    list('FR18-EXT-03', 'Token forged with the JWT secret hard-coded in the public repo is rejected', {
      technique: 'SEC', req: 'SEC-02, SEC-03 (CWE-798)', origin: 'Student extension', bug: 'BUG-FR18-03', auth: 'Bearer {{leakedSecretToken}}',
      prerequest: `${signer}
pm.collectionVariables.set('leakedSecretToken', sign({ id: 424242, role: 'admin', iat: Math.floor(Date.now() / 1000) }, 'super_secret_key_that_should_not_be_here'));`,
      tests: `${statusIn([401, 403])}${noOrders}`,
    }),
    list('FR18-EXT-04', 'Escalation chain: PUT /api/users/me role=admin, re-login, read all orders', {
      technique: 'SEC', req: 'SEC-06, SEC-03, FR-18', origin: 'Student extension', bug: 'BUG-FR10-04', auth: 'Bearer {{esc2Token}}',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
const email = 'esc2_' + Date.now() + '@hw06.test';
pm.sendRequest(lib.req('POST', '/api/register', null, { name: 'Esc2', email: email, password: 'Escal8te!' }), function () {
  pm.sendRequest(lib.req('POST', '/api/login', null, { email: email, password: 'Escal8te!' }), function (e, r) {
    pm.sendRequest(lib.req('PUT', '/api/users/me', r.json().token, { name: 'Esc2', role: 'admin' }), function () {
      pm.sendRequest(lib.req('POST', '/api/login', null, { email: email, password: 'Escal8te!' }), function (e2, r2) { pm.collectionVariables.set('esc2Token', r2.json().token); });
    });
  });
});`,
      tests: `${status(403)}${noOrders}`,
    }),
    list('FR18-EXT-05', 'Valid admin JWT sent with wrong scheme "Basic" is rejected', {
      technique: 'SEC', req: 'SEC-02', origin: 'Student extension', bug: 'BUG-FR18-04', auth: 'Basic {{adminToken}}',
      tests: `${status(401)}${noOrders}`,
    }),
  ],
};
