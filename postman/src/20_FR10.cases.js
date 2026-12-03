// FR-10 Order state machine - PUT /api/orders/:id/cancel (+ admin transitions used to drive the machine)
// Dropped (INVALID): AI-07 (duplicate of AI-06), AI-19 (moved to FR-18 input validation), AI-40 (race, not deterministic in Newman).

const pre = (state, extra, opts) => `
const lib = eval(pm.collectionVariables.get('lib'));
lib.prepareOrder('${state}', function () {${extra || ''}}${opts ? ', ' + JSON.stringify(opts) : ''});`;

// read back the order (admin list) and assert its status
const rb = (expected, v) => `
(function () {
  const lib = eval(pm.collectionVariables.get('lib'));
  const id = pm.collectionVariables.get('${v || 'orderId'}');
  lib.getOrder(id, function (o) {
    pm.test('read-back: order ' + id + ' status is "${expected}"', function () { pm.expect(o && o.status).to.eql('${expected}'); });
  });
})();`;

const status = (c) => `pm.test('status ${c}', function () { pm.response.to.have.status(${c}); });`;
const statusIn = (arr) => `pm.test('status in ${JSON.stringify(arr)}', function () { pm.expect(${JSON.stringify(arr)}).to.include(pm.response.code); });`;
const jsonErr = `
pm.test('JSON error body with non-empty message', function () {
  pm.expect(pm.response.headers.get('Content-Type') || '').to.include('application/json');
  const b = pm.response.json(); pm.expect(String(b.error || b.message || '')).to.not.be.empty;
});`;
const jsonMsg = `
pm.test('JSON body with non-empty message', function () { const b = pm.response.json(); pm.expect(b.message).to.be.a('string').and.not.empty; });`;

const cancel = (id, title, technique, extra) => Object.assign({
  id, title, technique: technique || 'ST', req: 'FR-10', method: 'PUT', path: '/api/orders/{{orderId}}/cancel', auth: 'user',
}, extra);
const adminSet = (id, title, target, extra) => Object.assign({
  id, title, technique: 'ST', req: 'FR-10, FR-18', method: 'PUT', path: '/api/admin/orders/{{orderId}}/status', auth: 'admin', body: { status: target },
}, extra);

module.exports = {
  folder: 'FR-10 Order state machine (PUT /api/orders/:id/cancel + transitions)',
  description: 'Pool B. Each case creates a fresh order and drives it to the precondition state through VALID admin transitions (lib.prepareOrder).',
  cases: [
    // ------------------------------------------------ user cancel: valid / invalid source states
    cancel('FR10-AI-01', 'Owner cancels own pending order', 'EP/ST', { origin: 'AI (VALID)', prerequest: pre('pending'), tests: `${status(200)}${jsonMsg}${rb('canceled')}` }),
    cancel('FR10-AI-02', 'Owner cancels own confirmed order', 'EP/ST', { origin: 'AI (VALID)', prerequest: pre('confirmed'), tests: `${status(200)}${jsonMsg}${rb('canceled')}` }),
    cancel('FR10-AI-03', 'Owner cannot cancel a shipping order', 'EP/ST', { origin: 'AI (VALID)', bug: 'BUG-FR10-01', prerequest: pre('shipping'), tests: `${status(400)}${rb('shipping')}` }),
    cancel('FR10-AI-04', 'Owner cannot cancel a delivered order (final state)', 'EP/ST', { origin: 'AI (VALID)', prerequest: pre('delivered'), tests: `${status(400)}${jsonErr}${rb('delivered')}` }),
    cancel('FR10-AI-05', 'Double cancel of an already canceled order', 'EP/ST', { origin: 'AI (VALID)', prerequest: pre('canceled'), tests: `${status(400)}${jsonErr}${rb('canceled')}` }),
    cancel('FR10-AI-06', "IDOR: user2 cancels user1's pending order", 'SEC', {
      origin: 'AI (INCOMPLETE: 403 only -> 403 or 404 accepted, spec does not fix the code)', req: 'FR-10, FR-11, SEC-02', auth: 'user2',
      prerequest: pre('pending'), tests: `${statusIn([403, 404])}${jsonErr}${rb('pending')}`,
    }),
    // ------------------------------------------------ authentication partitions
    cancel('FR10-AI-08', 'Cancel without Authorization header', 'SEC', { origin: 'AI (VALID)', req: 'SEC-02', auth: 'none', prerequest: pre('pending'), tests: `${status(401)}${jsonErr}${rb('pending')}` }),
    cancel('FR10-AI-09', 'Cancel with malformed token', 'SEC', { origin: 'AI (INCOMPLETE: 401 only -> 401/403)', req: 'SEC-02', auth: 'Bearer abc.def.ghi', prerequest: pre('pending'), tests: `${statusIn([401, 403])}${jsonErr}${rb('pending')}` }),
    cancel('FR10-AI-10', 'Cancel with token but no "Bearer " prefix', 'SEC/BVA', { origin: 'AI (INCOMPLETE: 401 only -> 401/403)', req: 'SEC-02', auth: '{{userToken}}', prerequest: pre('pending'), tests: `${statusIn([401, 403])}${jsonErr}${rb('pending')}` }),
    adminSet('FR10-AI-11', 'Forged alg=none JWT with role admin on admin endpoint', 'delivered', {
      technique: 'SEC', req: 'SEC-02, SEC-03', origin: 'AI (INCOMPLETE: 401 only -> 401/403)',
      auth: 'Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJpZCI6MSwicm9sZSI6ImFkbWluIn0.',
      prerequest: pre('pending'), tests: `${statusIn([401, 403])}${rb('pending')}`,
    }),
    cancel('FR10-AI-12', "Tampered JWT (id claim changed to user1, old signature)", 'SEC', {
      origin: 'AI (INCOMPLETE: 401 only -> 401/403)', req: 'SEC-02', auth: 'Bearer {{tamperedToken}}',
      prerequest: pre('pending', `
  const t = pm.collectionVariables.get('user2Token').split('.');
  const payload = JSON.parse(atob(t[1].replace(/-/g, '+').replace(/_/g, '/')));
  payload.id = Number(pm.collectionVariables.get('userId'));
  const b64 = btoa(JSON.stringify(payload)).replace(/=+$/, '').replace(/\\+/g, '-').replace(/\\//g, '_');
  pm.collectionVariables.set('tamperedToken', t[0] + '.' + b64 + '.' + t[2]);`),
      tests: `${statusIn([401, 403])}${rb('pending')}`,
    }),
    {
      id: 'FR10-AI-13', title: 'Token of a deleted user can no longer cancel', technique: 'SEC', req: 'SEC-02, FR-19', origin: 'AI (VALID)', bug: 'BUG-FR10-03',
      method: 'PUT', path: '/api/orders/{{orderId}}/cancel', auth: 'Bearer {{deletedUserToken}}',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
const email = 'del_' + Date.now() + '@hw06.test';
pm.sendRequest(lib.req('POST', '/api/register', null, { name: 'To Delete', email: email, password: 'Delete12!' }), function (e, r) {
  const uid = r.json().id;
  pm.sendRequest(lib.req('POST', '/api/login', null, { email: email, password: 'Delete12!' }), function (e2, r2) {
    const tok = r2.json().token; pm.collectionVariables.set('deletedUserToken', tok);
    pm.sendRequest(lib.req('POST', '/api/checkout', tok, { total_amount: 1000, shipping_address: 'x' }), function (e3, r3) {
      pm.collectionVariables.set('orderId', r3.json().orderId);
      pm.sendRequest(lib.req('DELETE', '/api/admin/users/' + uid, pm.collectionVariables.get('adminToken')), function () {});
    });
  });
});`,
      tests: `${statusIn([401, 403])}${rb('pending')}`,
    },
    // ------------------------------------------------ :id partitions
    cancel('FR10-AI-14', 'Non-existent order id (max + 1000)', 'BVA', { origin: 'AI (VALID)', path: '/api/orders/{{bigId}}/cancel', prerequest: pre('pending', `pm.collectionVariables.set('bigId', Number(pm.collectionVariables.get('orderId')) + 1000);`), tests: `${status(404)}${jsonErr}` }),
    cancel('FR10-AI-15', 'Lower boundary id 0', 'BVA', { origin: 'AI (VALID)', path: '/api/orders/0/cancel', tests: `${status(404)}${jsonErr}` }),
    cancel('FR10-AI-16', 'Non-numeric id "abc"', 'EP', { origin: 'AI (VALID)', path: '/api/orders/abc/cancel', tests: `${statusIn([400, 404])}${jsonErr}` }),
    cancel('FR10-AI-17', 'SQL injection in :id ("1 OR 1=1")', 'SEC', {
      origin: 'AI (VALID)', req: 'SEC-05', path: '/api/orders/1%20OR%201%3D1/cancel', prerequest: pre('pending'),
      tests: `${statusIn([400, 404])}${rb('pending')}`,
    }),
    cancel('FR10-AI-18', 'Extra body fields on cancel are ignored (mass assignment)', 'EP/SEC', {
      origin: 'AI (VALID)', body: { status: 'delivered', user_id: 999 }, prerequest: pre('pending'),
      tests: `${status(200)}${rb('canceled')}
(function () { const lib = eval(pm.collectionVariables.get('lib')); lib.getOrder(pm.collectionVariables.get('orderId'), function (o) {
  pm.test('user_id unchanged', function () { pm.expect(String(o.user_id)).to.eql(String(pm.collectionVariables.get('userId'))); }); }); })();`,
    }),
    // ------------------------------------------------ admin endpoint used by non-admins
    adminSet('FR10-AI-20', 'User token cannot drive the state machine via admin endpoint', 'confirmed', {
      technique: 'SEC', req: 'SEC-03, FR-12', origin: 'AI (VALID)', bug: 'BUG-FR18-01', auth: 'user',
      prerequest: pre('pending'), tests: `${status(403)}${rb('pending')}`,
    }),
    adminSet('FR10-AI-21', 'No token on admin status endpoint', 'confirmed', { technique: 'SEC', req: 'SEC-02', origin: 'AI (VALID)', auth: 'none', prerequest: pre('pending'), tests: `${status(401)}${jsonErr}${rb('pending')}` }),
    // ------------------------------------------------ schema
    cancel('FR10-AI-22', 'Schema of a successful cancel response', 'SCHEMA', {
      origin: 'AI (VALID)', req: 'API 4.6', prerequest: pre('pending'),
      tests: `${status(200)}
pm.test('application/json + {message: string}', function () {
  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');
  pm.response.to.have.jsonSchema({ type: 'object', required: ['message'], properties: { message: { type: 'string', minLength: 1 } } });
  pm.expect(pm.response.text()).to.not.include('password');
});`,
    }),
    cancel('FR10-AI-23', 'Schema of the error response for an illegal cancel', 'SCHEMA', {
      origin: 'AI (VALID)', prerequest: pre('delivered'),
      tests: `${status(400)}${jsonErr}
pm.test('no HTML / stack trace', function () { pm.expect(pm.response.text()).to.not.match(/<html|\\.js:|SQLITE/); });`,
    }),
    // ------------------------------------------------ admin transitions (valid edges)
    adminSet('FR10-AI-24', 'Forward lifecycle pending -> confirmed -> shipping -> delivered', 'delivered', {
      origin: 'AI (VALID)', prerequest: pre('shipping'), tests: `${status(200)}${rb('delivered')}`,
      description: 'prepareOrder already performed pending->confirmed->shipping with 200; this request does shipping->delivered.',
    }),
    adminSet('FR10-AI-25', 'Admin cancels a pending order', 'canceled', { origin: 'AI (VALID)', prerequest: pre('pending'), tests: `${status(200)}${rb('canceled')}` }),
    adminSet('FR10-AI-26', 'Admin cancels a confirmed order', 'canceled', { origin: 'AI (VALID)', prerequest: pre('confirmed'), tests: `${status(200)}${rb('canceled')}` }),
    // ------------------------------------------------ admin transitions (invalid edges)
    adminSet('FR10-AI-27', 'Illegal skip pending -> shipping', 'shipping', { origin: 'AI (VALID, split into 27/27b)', prerequest: pre('pending'), tests: `${status(400)}${jsonErr}${rb('pending')}` }),
    adminSet('FR10-AI-27b', 'Illegal skip pending -> delivered', 'delivered', { origin: 'AI (VALID)', prerequest: pre('pending'), tests: `${status(400)}${jsonErr}${rb('pending')}` }),
    adminSet('FR10-AI-28', 'Illegal skip confirmed -> delivered', 'delivered', { origin: 'AI (VALID)', prerequest: pre('confirmed'), tests: `${status(400)}${jsonErr}${rb('confirmed')}` }),
    adminSet('FR10-AI-29', 'Illegal backward shipping -> confirmed', 'confirmed', { origin: 'AI (VALID)', prerequest: pre('shipping'), tests: `${status(400)}${jsonErr}${rb('shipping')}` }),
    adminSet('FR10-AI-30', 'Final state delivered: delivered -> canceled rejected', 'canceled', { origin: 'AI (VALID)', prerequest: pre('delivered'), tests: `${status(400)}${jsonErr}${rb('delivered')}` }),
    adminSet('FR10-AI-31', 'Final state canceled: canceled -> delivered rejected', 'delivered', { origin: 'AI (VALID)', bug: 'BUG-FR10-02', prerequest: pre('canceled'), tests: `${status(400)}${jsonErr}${rb('canceled')}` }),
    adminSet('FR10-AI-31b', 'Final state canceled: canceled -> confirmed rejected', 'confirmed', { origin: 'AI (VALID)', prerequest: pre('canceled'), tests: `${status(400)}${jsonErr}${rb('canceled')}` }),
    adminSet('FR10-AI-32', 'Same-state transition confirmed -> confirmed rejected', 'confirmed', { origin: 'AI (VALID)', prerequest: pre('confirmed'), tests: `${status(400)}${jsonErr}${rb('confirmed')}` }),
    adminSet('FR10-AI-33', 'Admin cancel from shipping (edge absent from diagram)', 'canceled', {
      origin: 'AI (VALID; spec ambiguity documented: diagram is the oracle)', prerequest: pre('shipping'), tests: `${status(400)}${jsonErr}${rb('shipping')}`,
    }),
    // ------------------------------------------------ paths (1-switch)
    cancel('FR10-AI-34', 'Path: confirm -> user cancel -> admin ship is refused', 'ST', {
      origin: 'AI (VALID)', prerequest: pre('confirmed'),
      tests: `${status(200)}
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('PUT', '/api/admin/orders/' + pm.collectionVariables.get('orderId') + '/status', pm.collectionVariables.get('adminToken'), { status: 'shipping' }), function (e, r) {
  pm.test('admin ship after cancel -> 400', function () { pm.expect(r.code).to.eql(400); });
});${rb('canceled')}`,
    }),
    cancel('FR10-AI-35', 'Path: ship -> user cancel refused -> delivery still works', 'ST', {
      origin: 'AI (VALID)', bug: 'BUG-FR10-01', prerequest: pre('shipping'),
      tests: `${status(400)}
const lib = eval(pm.collectionVariables.get('lib'));
pm.sendRequest(lib.req('PUT', '/api/admin/orders/' + pm.collectionVariables.get('orderId') + '/status', pm.collectionVariables.get('adminToken'), { status: 'delivered' }), function (e, r) {
  pm.test('admin can still deliver -> 200', function () { pm.expect(r.code).to.eql(200); });
});`,
    }),
    // ------------------------------------------------ security on the transitions
    adminSet('FR10-AI-36', 'SQL injection in admin status body', "canceled'; UPDATE orders SET status='delivered'--", {
      technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', prerequest: pre('pending'),
      tests: `${status(400)}${rb('pending')}
pm.test('no SQL text in body', function () { pm.expect(pm.response.text()).to.not.match(/SQLITE|syntax/i); });`,
    }),
    adminSet('FR10-AI-37', 'SQL injection in :id of admin status endpoint', 'canceled', {
      technique: 'SEC', req: 'SEC-05', origin: 'AI (VALID)', path: '/api/admin/orders/1%20OR%201%3D1/status', prerequest: pre('pending'),
      tests: `${statusIn([400, 404])}${rb('pending')}`,
    }),
    cancel('FR10-AI-38', 'XSS shipping_address stored literally across transitions', 'SEC', {
      origin: 'AI (INCOMPLETE: UI check not API-testable -> moved to FR18-EXT-01; API part kept)', req: 'SEC-04',
      prerequest: pre('confirmed', '', { address: '<img src=x onerror=alert(1)>' }),
      tests: `${status(200)}${rb('canceled')}
(function () { const lib = eval(pm.collectionVariables.get('lib')); lib.getOrder(pm.collectionVariables.get('orderId'), function (o) {
  pm.test('shipping_address returned as the exact literal string', function () { pm.expect(o.shipping_address).to.eql('<img src=x onerror=alert(1)>'); }); }); })();`,
    }),
    adminSet('FR10-AI-39', 'No information disclosure on illegal transition error', 'pending', {
      technique: 'SEC', req: 'SEC-01, SEC-05', origin: 'AI (VALID)', prerequest: pre('shipping'),
      tests: `${status(400)}${jsonErr}
pm.test('no stack trace / SQL / password in body', function () { pm.expect(pm.response.text()).to.not.match(/ at |\\.js:|SQLITE_|SELECT |password/); });`,
    }),
    // ------------------------------------------------ own extensions
    adminSet('FR10-EXT-01', 'Role escalation chain: user sets role=admin via profile, then confirms own order', 'confirmed', {
      technique: 'SEC/ST', req: 'SEC-06, SEC-03, FR-10', origin: 'Student extension', bug: 'BUG-FR10-04', auth: 'Bearer {{escToken}}',
      prerequest: `
const lib = eval(pm.collectionVariables.get('lib'));
const email = 'esc_' + Date.now() + '@hw06.test';
pm.sendRequest(lib.req('POST', '/api/register', null, { name: 'Esc', email: email, password: 'Escal8te!' }), function () {
  pm.sendRequest(lib.req('POST', '/api/login', null, { email: email, password: 'Escal8te!' }), function (e, r) {
    const t = r.json().token;
    pm.sendRequest(lib.req('PUT', '/api/users/me', t, { name: 'Esc', role: 'admin' }), function () {
      pm.sendRequest(lib.req('POST', '/api/login', null, { email: email, password: 'Escal8te!' }), function (e2, r2) {
        pm.collectionVariables.set('escToken', r2.json().token);
        lib.prepareOrder('pending', function () {}, { ownerTokenVar: 'escToken' });
      });
    });
  });
});`,
      tests: `${status(403)}${rb('pending')}`,
    }),
    cancel('FR10-EXT-02', '2-switch path: user cancels while shipping, admin then marks it delivered', 'ST', {
      origin: 'Student extension', bug: 'BUG-FR10-01, BUG-FR10-02', prerequest: pre('shipping'),
      tests: `
const lib = eval(pm.collectionVariables.get('lib'));
const first = pm.response.code;
pm.sendRequest(lib.req('PUT', '/api/admin/orders/' + pm.collectionVariables.get('orderId') + '/status', pm.collectionVariables.get('adminToken'), { status: 'delivered' }), function (e, r) {
  pm.test('sequence must be (400 user cancel, 200 deliver) - never (200 cancel, 200 deliver)', function () { pm.expect([first, r.code]).to.eql([400, 200]); });
});`,
    }),
    cancel('FR10-EXT-03', 'Non-canonical id alias "0<id>" must not address order <id>', 'EP/BVA', {
      origin: 'Student extension', bug: 'BUG-FR10-06', path: '/api/orders/0{{orderId}}/cancel', prerequest: pre('pending'),
      tests: `${statusIn([400, 404])}${rb('pending')}`,
    }),
    {
      id: 'FR10-EXT-04', title: 'Initial state cannot be injected at checkout (status:"delivered" in body)', technique: 'ST/SEC', req: 'FR-10 (start state = pending)', origin: 'Student extension',
      method: 'POST', path: '/api/checkout', auth: 'user', body: { total_amount: 200000, shipping_address: 'x', status: 'delivered' },
      tests: `${status(200)}
pm.collectionVariables.set('orderId', pm.response.json().orderId);${rb('pending')}`,
    },
    {
      id: 'FR10-EXT-05', title: 'Session token must expire (JWT has exp claim)', technique: 'SEC', req: 'SEC-02', origin: 'Student extension', bug: 'BUG-FR10-05',
      method: 'POST', path: '/api/login', auth: 'none', body: { email: '{{userEmail}}', password: '{{userPassword}}' },
      tests: `${status(200)}
const p = JSON.parse(atob(pm.response.json().token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
pm.test('JWT payload contains exp (token lifetime limited)', function () { pm.expect(p).to.have.property('exp'); });`,
    },
  ],
};
