// Setup folder: obtains tokens used by the test cases. Not counted as test cases.
module.exports = {
  folder: '00 Setup (tokens & test data)',
  description: 'Logs in the seeded admin/user, registers a second user (for IDOR) with a unique e-mail.',
  cases: [
    {
      id: 'SETUP-01', title: 'Login admin', method: 'POST', path: '/api/login', auth: 'none',
      body: { email: '{{adminEmail}}', password: '{{adminPassword}}' },
      tests: `
pm.test('admin login 200', function () { pm.response.to.have.status(200); });
pm.collectionVariables.set('adminToken', pm.response.json().token);`,
    },
    {
      id: 'SETUP-02', title: 'Login user (test@eshop.com)', method: 'POST', path: '/api/login', auth: 'none',
      body: { email: '{{userEmail}}', password: '{{userPassword}}' },
      tests: `
pm.test('user login 200', function () { pm.response.to.have.status(200); });
pm.collectionVariables.set('userToken', pm.response.json().token);
pm.collectionVariables.set('userId', pm.response.json().user.id);`,
    },
    {
      id: 'SETUP-03', title: 'Register second user (user2)', method: 'POST', path: '/api/register', auth: 'none',
      prerequest: `pm.collectionVariables.set('user2Email', 'u2_' + Date.now() + '@hw06.test');`,
      body: { name: 'User Two', email: '{{user2Email}}', password: 'User2pass!' },
      tests: `pm.test('register 200', function () { pm.response.to.have.status(200); });`,
    },
    {
      id: 'SETUP-04', title: 'Login second user (user2)', method: 'POST', path: '/api/login', auth: 'none',
      body: { email: '{{user2Email}}', password: 'User2pass!' },
      tests: `
pm.test('user2 login 200', function () { pm.response.to.have.status(200); });
pm.collectionVariables.set('user2Token', pm.response.json().token);`,
    },
  ],
};
