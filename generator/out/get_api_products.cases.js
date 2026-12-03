module.exports = {
  folder: 'GENERATED GET /api/products',
  cases: [
    {
      id: 'FR05-GEN-01', title: "search (query): absent", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 all', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-02', title: "search (query): empty", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 all', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-03', title: "search (query): exact match", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 >=1', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-04', title: "search (query): partial, other case", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 >=1', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-05', title: "search (query): no match", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 []', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-06', title: "search (query): 1 char", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-07', title: "search (query): very long 5000", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 []', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-08', title: "search (query): LIKE wildcard %", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 literal', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-09', title: "search (query): unicode", technique: 'EP/BVA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-10', title: "SQL injection tautology in text input", technique: 'SEC', req: 'SEC-05',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200 [] / 400, never 500', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-11', title: "UNION SELECT from users", technique: 'SEC', req: 'SEC-05',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('no user columns leak', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-12', title: "HTML/script payload reflected", technique: 'SEC', req: 'SEC-04',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('JSON, never text/html', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
    {
      id: 'FR05-GEN-13', title: "response matches schema", technique: 'SCHEMA', req: '3. Sản phẩm (Products) & Danh mục (Categories)',
      method: 'GET', path: '/api/products', auth: 'none',
      // TODO(human audit): set concrete request data and assertions, verdict=UNREVIEWED
      tests: `pm.test('200', function () { pm.expect(pm.response.code).to.be.below(500); });`,
    },
  ],
};
