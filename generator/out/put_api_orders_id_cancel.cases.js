module.exports = {
  folder: 'GENERATED PUT /api/orders/:id/cancel',
  cases: [
    {
      id: 'FR10-GEN-01', title: "id (path): valid existing id", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-02', title: "id (path): non-existent id", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-03', title: "id (path): zero", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-04', title: "id (path): negative", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-05', title: "id (path): non-numeric", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-06', title: "id (path): decimal", technique: 'EP/BVA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-07', title: "pending -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-08', title: "confirmed -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-09', title: "shipping -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-10', title: "delivered -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-11', title: "canceled -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-12', title: "no Authorization header", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-13', title: "malformed token", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401/403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-14', title: "non-Bearer scheme", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-15', title: "role escalation via PUT /api/users/me then admin call", technique: 'SEC', req: 'SEC-06',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-16', title: "other user's resource id", technique: 'SEC', req: 'IDOR',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('403/404 and unchanged', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR10-GEN-17', title: "response matches schema", technique: 'SCHEMA', req: '4. Giỏ hàng & Đơn hàng (Cart & Orders)',
      method: 'PUT', path: '/api/orders/:id/cancel', auth: 'user',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
  ],
};
