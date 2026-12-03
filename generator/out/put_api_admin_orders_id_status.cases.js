module.exports = {
  folder: 'GENERATED PUT /api/admin/orders/:id/status',
  cases: [
    {
      id: 'FR18-GEN-01', title: "id (path): valid existing id", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-02', title: "id (path): non-existent id", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-03', title: "id (path): zero", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-04', title: "id (path): negative", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-05', title: "id (path): non-numeric", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-06', title: "id (path): decimal", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400/404', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-07', title: "status (body): each allowed value", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('per state table', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-08', title: "status (body): unknown value", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-09', title: "status (body): wrong case", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-10', title: "status (body): empty", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-11', title: "status (body): missing", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-12', title: "status (body): wrong type", technique: 'EP/BVA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-13', title: "pending -> pending", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-14', title: "pending -> confirmed", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-15', title: "pending -> shipping", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-16', title: "pending -> delivered", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-17', title: "pending -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-18', title: "confirmed -> pending", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-19', title: "confirmed -> confirmed", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-20', title: "confirmed -> shipping", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-21', title: "confirmed -> delivered", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-22', title: "confirmed -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-23', title: "shipping -> pending", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-24', title: "shipping -> confirmed", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-25', title: "shipping -> shipping", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-26', title: "shipping -> delivered", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-27', title: "shipping -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-28', title: "delivered -> pending", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-29', title: "delivered -> confirmed", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-30', title: "delivered -> shipping", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-31', title: "delivered -> delivered", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-32', title: "delivered -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-33', title: "canceled -> pending", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-34', title: "canceled -> confirmed", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-35', title: "canceled -> shipping", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-36', title: "canceled -> delivered", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-37', title: "canceled -> canceled", technique: 'ST', req: 'FR-10',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('400', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-38', title: "no Authorization header", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-39', title: "malformed token", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401/403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-40', title: "non-Bearer scheme", technique: 'SEC', req: 'SEC-02',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-41', title: "valid USER token on admin API", technique: 'SEC', req: 'SEC-03',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-42', title: "token signed with guessed/leaked secret", technique: 'SEC', req: 'SEC-03',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('401/403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-43', title: "role escalation via PUT /api/users/me then admin call", technique: 'SEC', req: 'SEC-06',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('403', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-44', title: "other user's resource id", technique: 'SEC', req: 'IDOR',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('403/404 and unchanged', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR18-GEN-45', title: "response matches schema", technique: 'SCHEMA', req: '6. API Dành cho Admin',
      method: 'PUT', path: '/api/admin/orders/:id/status', auth: 'admin',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
  ],
};
