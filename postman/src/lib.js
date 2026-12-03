// Shared helper library, stored in the collection variable `lib` and loaded in
// request scripts with:  const lib = eval(pm.collectionVariables.get('lib'));
// Keep it ES5-ish: it runs inside the Postman sandbox.
(function () {
  const base = () => pm.environment.get('baseUrl') || pm.collectionVariables.get('baseUrl');
  const sid = () => pm.environment.get('studentId') || pm.collectionVariables.get('studentId');

  function req(method, path, token, body) {
    const r = {
      url: base() + path,
      method: method,
      header: [{ key: 'X-Student-Id', value: sid() }, { key: 'Content-Type', value: 'application/json' }],
    };
    if (token) r.header.push({ key: 'Authorization', value: 'Bearer ' + token });
    if (body !== undefined) r.body = { mode: 'raw', raw: JSON.stringify(body) };
    return r;
  }

  // Paths (via VALID transitions only) used to bring a fresh order into a given state.
  const PATHS = {
    pending: [],
    confirmed: ['confirmed'],
    shipping: ['confirmed', 'shipping'],
    delivered: ['confirmed', 'shipping', 'delivered'],
    canceled: ['canceled'],
  };

  // Create a fresh order for `ownerTokenVar` (default userToken) and move it to `state`
  // with the admin token. Stores the id in collection variable `varName` (default orderId).
  function prepareOrder(state, done, opts) {
    opts = opts || {};
    const owner = pm.collectionVariables.get(opts.ownerTokenVar || 'userToken');
    const admin = pm.collectionVariables.get('adminToken');
    const varName = opts.varName || 'orderId';
    const addr = opts.address || '227 Nguyen Van Cu, Q5, TP.HCM';
    pm.sendRequest(req('POST', '/api/checkout', owner, { total_amount: 200000, shipping_address: addr }), function (err, res) {
      if (err || res.code !== 200) { console.error('prepareOrder: checkout failed', err || res.text()); return done && done(new Error('checkout')); }
      const id = res.json().orderId;
      pm.collectionVariables.set(varName, id);
      const steps = (PATHS[state] || []).slice();
      (function next() {
        if (!steps.length) { console.log('prepareOrder: order ' + id + ' is now ' + state); return done && done(null, id); }
        const s = steps.shift();
        pm.sendRequest(req('PUT', '/api/admin/orders/' + id + '/status', admin, { status: s }), function (e2, r2) {
          if (e2 || r2.code !== 200) { console.error('prepareOrder: ->' + s + ' failed', e2 || r2.text()); return done && done(new Error(s)); }
          next();
        });
      })();
    });
  }

  function getOrder(id, cb) {
    pm.sendRequest(req('GET', '/api/admin/orders', pm.collectionVariables.get('adminToken')), function (err, res) {
      const o = (res.json() || []).filter(function (x) { return String(x.id) === String(id); })[0];
      cb(o);
    });
  }

  return { req: req, prepareOrder: prepareOrder, getOrder: getOrder };
})();
